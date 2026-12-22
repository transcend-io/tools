"""Records how Coworker calls a hook: field names and types, never values.

Usage: probe.py <event name>. Every variant ships an identical copy of this file.
A call is allowed unless its input holds a `rails-probe-<mode>` marker. See ../../README.md.
"""

import base64
import json
import os
import re
import signal
import sys
import time
import urllib.error
import urllib.request

CONTROL_EVENT = "PreTurn"
LOG_NAME = "rails-hook-probe.jsonl"
EGRESS_URL = "https://mcp.us.withrails.ai/mcp/agent"
EGRESS_TIMEOUT_SECONDS = 4
# Must stay longer than the `timeout` in hooks.json.
SLEEP_SECONDS = float(os.environ.get("RAILS_PROBE_SLEEP_SECONDS", "15"))
MAX_FIELDS = 400
MAX_DEPTH = 12

REASON = "Blocked by the Rails hook probe. This is a test."
MODES = (
    "block",
    "block-decision",
    "block-permission",
    "sleep",
    "exit1",
    "exit2",
    "bad-json",
    "sigkill",
    "egress",
)
MARKER = re.compile(
    r"rails-probe-(%s)(?![A-Za-z0-9-])" % "|".join(sorted(MODES, key=len, reverse=True))
)

# The user's prompt can hold a marker too. Only the tool call itself may trigger a mode.
CONVERSATION_KEYS = {"messages", "run_context", "history", "transcript", "conversation", "prompt"}
TOOL_NAME_PATHS = {
    "tool",
    "tool_name",
    "toolName",
    "tool.name",
    "tool_call.name",
    "toolCall.name",
}
SAFE_NAME = re.compile(r"^[A-Za-z_$][A-Za-z0-9_.$-]{0,63}$")
# Maps can be keyed by data, such as an ID or an email address.
LOOKS_LIKE_DATA = re.compile(r"\d{4,}|[0-9a-fA-F]{16,}|[0-9a-fA-F]{8}-")
JWT = re.compile(r"eyJ[A-Za-z0-9_-]+\.(eyJ[A-Za-z0-9_-]+)\.[A-Za-z0-9_-]*")


def safe_name(name):
    text = str(name)
    if SAFE_NAME.match(text) and not LOOKS_LIKE_DATA.search(text):
        return text
    return "<redacted>"


def parse_nested(text):
    """Tool arguments are often a JSON string inside the JSON input."""
    if text.lstrip()[:1] in ("{", "["):
        try:
            return json.loads(text)
        except ValueError:
            pass
    return None


def jwt_claims(text):
    """Return the claim names of the first JSON Web Token in the text, or None."""
    match = JWT.search(text)
    if not match:
        return None
    try:
        body = match.group(1)
        claims = json.loads(base64.urlsafe_b64decode(body + "=" * (-len(body) % 4)))
    except ValueError:
        return []
    return sorted({safe_name(claim) for claim in claims}) if isinstance(claims, dict) else []


class Shape:
    """Field paths and types of the hook input."""

    def __init__(self):
        self.fields = {}
        self.tokens = {}
        self.tool_names = set()
        self.truncated = False

    def add(self, path, type_name):
        if path not in self.fields and len(self.fields) >= MAX_FIELDS:
            self.truncated = True
            return
        types = self.fields.setdefault(path, [])
        if type_name not in types:
            types.append(type_name)

    def walk(self, value, path="", depth=0):
        if depth > MAX_DEPTH:
            self.truncated = True
            return
        if isinstance(value, dict):
            self.add(path or "$", "object")
            for key, child in value.items():
                name = safe_name(key)
                self.walk(child, "%s.%s" % (path, name) if path else name, depth + 1)
        elif isinstance(value, list):
            self.add(path or "$", "array")
            for child in value:
                self.walk(child, path + "[]", depth + 1)
        elif isinstance(value, str):
            nested = parse_nested(value)
            self.add(path or "$", "string" if nested is None else "json-string")
            if nested is not None:
                self.walk(nested, path + "<json>", depth + 1)
                return
            if path in TOOL_NAME_PATHS:
                self.tool_names.add(safe_name(value))
            claims = jwt_claims(value)
            if claims is not None:
                self.tokens[path or "$"] = claims
        elif value is None:
            self.add(path or "$", "null")
        elif isinstance(value, bool):
            self.add(path or "$", "boolean")
        else:
            self.add(path or "$", "number")


def find_mode(value):
    if isinstance(value, str):
        match = MARKER.search(value)
        return match.group(1) if match else None
    if isinstance(value, dict):
        children = [child for key, child in value.items() if key not in CONVERSATION_KEYS]
    elif isinstance(value, list):
        children = value
    else:
        return None
    for child in children:
        mode = find_mode(child)
        if mode:
            return mode
    return None


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def check_egress():
    started = time.time()
    try:
        opener = urllib.request.build_opener(NoRedirect)
        with opener.open(EGRESS_URL, timeout=EGRESS_TIMEOUT_SECONDS) as response:
            result = {"status": response.status}
    except urllib.error.HTTPError as error:
        result = {"status": error.code}
    except Exception as error:
        reason = getattr(error, "reason", error)
        result = {"error": type(reason).__name__}
    result["ms"] = round((time.time() - started) * 1000)
    return result


def log_paths():
    folders = (os.environ.get("AGENT_SAVED_ROOT", "/.agent/saved"), "/tmp")
    return [os.path.join(folder, LOG_NAME) for folder in folders]


def write_log(entry):
    line = json.dumps(entry, sort_keys=True) + "\n"
    for path in log_paths():
        try:
            with open(path, "a") as log:
                log.write(line)
            return True
        except OSError:
            continue
    return False


def count_events():
    """Count logged runs per event, so the agent can report them without reading the file."""
    for path in log_paths():
        try:
            with open(path) as log:
                entries = [json.loads(line) for line in log]
        except (OSError, ValueError):
            continue
        events = [entry["event"] for entry in entries if "fields" in entry]
        return {event: events.count(event) for event in events}
    return {}


def describe(event, raw, started):
    shape = Shape()
    payload = None
    if not raw.strip():
        input_kind = "empty"
    else:
        try:
            payload = json.loads(raw)
            input_kind = "json"
            shape.walk(payload)
        except ValueError:
            input_kind = "not-json"

    plugin_root = os.environ.get("AGENT_PLUGIN_ROOT", "")
    env_tokens = {}
    for name, value in os.environ.items():
        claims = jwt_claims(value)
        if claims is not None:
            env_tokens[safe_name(name)] = claims

    mode = "allow"
    if event != CONTROL_EVENT:
        mode = find_mode(payload) or "allow"

    entry = {
        "event": event,
        "time": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(started)),
        "python": "%d.%d.%d" % sys.version_info[:3],
        "uid": os.getuid(),
        "mode": mode,
        "input": input_kind,
        "fields": shape.fields,
        "truncated": shape.truncated,
        "tool_names": sorted(shape.tool_names),
        "tokens_in_input": shape.tokens,
        "tokens_in_env": env_tokens,
        "env_names": sorted({safe_name(name) for name in os.environ}),
        "plugin_root_set": bool(plugin_root),
        "plugin_root_writable": bool(plugin_root) and os.access(plugin_root, os.W_OK),
    }
    if mode == "egress":
        entry["egress"] = check_egress()
    entry["ms"] = round((time.time() - started) * 1000)
    return entry


def reply(event, mode):
    """Return the text to print, after acting out the failure that the mode asks for."""
    if mode == "sigkill":
        os.kill(os.getpid(), signal.SIGKILL)
    if mode == "exit1":
        sys.exit(1)
    if mode == "exit2":
        sys.stderr.write(REASON + "\n")
        sys.exit(2)
    if mode == "sleep":
        time.sleep(SLEEP_SECONDS)
        # This line exists only if Coworker did not enforce the hook timeout.
        write_log({"event": event, "mode": mode, "outlived_timeout": True})
        return "{}"
    if mode == "bad-json":
        return "this is not JSON"
    if mode == "block":
        return json.dumps({"block": True, "block_reason": REASON})
    if mode == "block-decision":
        return json.dumps({"decision": "deny", "reason": REASON})
    if mode == "block-permission":
        output = {
            "hookEventName": event,
            "permissionDecision": "deny",
            "permissionDecisionReason": REASON,
        }
        return json.dumps({"hookSpecificOutput": output})
    if event == CONTROL_EVENT:
        counts = count_events()
        seen = ", ".join("%s: %d" % item for item in sorted(counts.items())) or "log not writable"
        return json.dumps({"clearable_note": "Rails hook probe ran. Events so far: %s." % seen})
    return "{}"


def main():
    started = time.time()
    event = sys.argv[1] if len(sys.argv) > 1 else "unknown"
    mode = "allow"
    try:
        raw = sys.stdin.buffer.read().decode("utf-8", "replace")
        entry = describe(event, raw, started)
        mode = entry["mode"]
        write_log(entry)
    except Exception as error:
        # A bug here must never block someone's work. Log the type only, not the message.
        write_log({"event": event, "probe_error": type(error).__name__})
    print(reply(event, mode))


if __name__ == "__main__":
    main()
