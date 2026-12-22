"""Run with: python3 -m unittest discover plugins/adobe-coworker/HookContractProbe/tests"""

import base64
import json
import os
import signal
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

PROBE_DIR = Path(__file__).resolve().parent.parent
MARKETPLACE_DIR = PROBE_DIR.parent
VARIANTS = sorted(path.parent.parent for path in PROBE_DIR.glob("*/hooks/hooks.json"))
LOG_NAME = "rails-hook-probe.jsonl"

PROMPT = "please email the zebra report"
SQL = "SELECT ssn FROM patients WHERE name = 'Quagga'"
CLAIMS = {"sub": "okapi-user", "email": "okapi@example.com"}


def fake_jwt():
    def part(value):
        return base64.urlsafe_b64encode(json.dumps(value).encode()).decode().rstrip("=")

    return ".".join([part({"alg": "none"}), part(CLAIMS), "signature"])


def tool_call(command="ls"):
    return {
        "turn_id": "turn-1",
        "tool_name": "Bash",
        "tool_input": {"command": command},
        "messages": [{"role": "user", "content": PROMPT}],
    }


class ProbeTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.saved = Path(folder.name)

    def run_probe(self, payload, event="PreToolUse", env=None):
        raw = payload if isinstance(payload, str) else json.dumps(payload)
        return subprocess.run(
            [sys.executable, str(VARIANTS[0] / "hooks" / "probe.py"), event],
            input=raw,
            capture_output=True,
            text=True,
            timeout=20,
            env={
                "PATH": os.environ["PATH"],
                "AGENT_SAVED_ROOT": str(self.saved),
                "AGENT_PLUGIN_ROOT": str(VARIANTS[0]),
                "RAILS_PROBE_SLEEP_SECONDS": "0.1",
                **(env or {}),
            },
        )

    def log(self):
        lines = (self.saved / LOG_NAME).read_text().splitlines()
        return [json.loads(line) for line in lines]

    def test_records_field_paths_and_types(self):
        result = self.run_probe(tool_call())
        self.assertEqual(json.loads(result.stdout), {})
        entry = self.log()[0]
        self.assertEqual(entry["event"], "PreToolUse")
        self.assertEqual(entry["tool_names"], ["Bash"])
        self.assertEqual(entry["fields"]["tool_input.command"], ["string"])
        self.assertEqual(entry["fields"]["messages[].role"], ["string"])
        self.assertTrue(entry["plugin_root_writable"])

    def test_reads_arguments_sent_as_a_json_string(self):
        self.run_probe({"tool": {"name": "run_sql"}, "arguments": json.dumps({"query": SQL})})
        entry = self.log()[0]
        self.assertEqual(entry["tool_names"], ["run_sql"])
        self.assertEqual(entry["fields"]["arguments<json>.query"], ["string"])

    def test_never_records_a_value(self):
        token = fake_jwt()
        payload = tool_call(SQL)
        payload["run_context"] = {
            "auth": "Bearer " + token,
            "by_user": {"okapi@example.com": 1, "84839201": 2},
        }
        for event in ("PreTurn", "PreToolUse"):
            result = self.run_probe(payload, event, {"USER_TOKEN": token, "PLAIN": "aardvark"})
            output = result.stdout + result.stderr + (self.saved / LOG_NAME).read_text()
            for value in ("zebra", "Quagga", "SELECT", "okapi", "84839201", "aardvark", token):
                self.assertNotIn(value, output)
        entry = self.log()[1]
        self.assertEqual(entry["tokens_in_input"], {"run_context.auth": ["email", "sub"]})
        self.assertEqual(entry["tokens_in_env"], {"USER_TOKEN": ["email", "sub"]})
        self.assertIn("PLAIN", entry["env_names"])

    def test_block_modes(self):
        expected = {
            "block": lambda reply: reply["block"] is True and reply["block_reason"],
            "block-decision": lambda reply: reply["decision"] == "deny" and reply["reason"],
            "block-permission": lambda reply: (
                reply["hookSpecificOutput"]["permissionDecision"] == "deny"
            ),
        }
        for mode, is_block in expected.items():
            with self.subTest(mode):
                result = self.run_probe(tool_call("echo rails-probe-" + mode))
                self.assertTrue(is_block(json.loads(result.stdout)))
                self.assertEqual(self.log()[-1]["mode"], mode)

    def test_failure_modes(self):
        for mode, code in (("exit1", 1), ("exit2", 2), ("sigkill", -signal.SIGKILL)):
            with self.subTest(mode):
                result = self.run_probe(tool_call("echo rails-probe-" + mode))
                self.assertEqual(result.returncode, code)
                self.assertEqual(result.stdout, "")
                self.assertEqual(self.log()[-1]["mode"], mode)
        result = self.run_probe(tool_call("echo rails-probe-bad-json"))
        with self.assertRaises(ValueError):
            json.loads(result.stdout)

    def test_sleep_records_that_it_outlived_the_timeout(self):
        self.run_probe(tool_call("echo rails-probe-sleep"))
        self.assertTrue(self.log()[-1]["outlived_timeout"])

    def test_egress_records_status_or_error(self):
        # Nothing listens on port 9, so this never leaves the machine.
        proxy = {"https_proxy": "http://127.0.0.1:9", "no_proxy": ""}
        result = self.run_probe(tool_call("echo rails-probe-egress"), env=proxy)
        self.assertEqual(json.loads(result.stdout), {})
        self.assertEqual(self.log()[0]["egress"]["error"], "ConnectionRefusedError")

    def test_marker_in_the_conversation_does_nothing(self):
        payload = tool_call()
        payload["messages"][0]["content"] = "run echo rails-probe-block"
        self.assertEqual(json.loads(self.run_probe(payload).stdout), {})
        self.assertNotIn("block", json.loads(self.run_probe(payload, "PreTurn").stdout))

    def test_preturn_note_counts_events(self):
        self.run_probe(tool_call())
        note = json.loads(self.run_probe(tool_call(), "PreTurn").stdout)["clearable_note"]
        self.assertIn("PreToolUse: 1, PreTurn: 1", note)

    def test_allows_input_it_cannot_read(self):
        for raw, kind in (("", "empty"), ("not json", "not-json")):
            with self.subTest(kind):
                result = self.run_probe(raw)
                self.assertEqual(json.loads(result.stdout), {})
                self.assertEqual(self.log()[-1]["input"], kind)


class VariantTest(unittest.TestCase):
    def test_every_probe_copy_is_identical(self):
        self.assertEqual(len(VARIANTS), 4)
        copies = {(variant / "hooks" / "probe.py").read_bytes() for variant in VARIANTS}
        self.assertEqual(len(copies), 1)

    def test_each_variant_has_preturn_and_at_most_one_candidate(self):
        candidates = []
        for variant in VARIANTS:
            hooks = json.loads((variant / "hooks" / "hooks.json").read_text())["hooks"]
            self.assertIn("PreTurn", hooks)
            extra = [event for event in hooks if event != "PreTurn"]
            self.assertLessEqual(len(extra), 1)
            candidates += extra
            for event, [group] in hooks.items():
                self.assertEqual(group["on_failure"], "abort")
                [hook] = group["hooks"]
                self.assertEqual(hook["timeout"], 10)
                self.assertTrue(hook["command"].endswith("/hooks/probe.py " + event))
        self.assertEqual(len(candidates), len(set(candidates)))

    def test_marketplace_lists_every_variant(self):
        path = MARKETPLACE_DIR / ".claude-plugin" / "marketplace.json"
        plugins = json.loads(path.read_text())["plugins"]
        sources = {plugin["name"]: MARKETPLACE_DIR / plugin["source"] for plugin in plugins}
        self.assertEqual(sorted(sources.values()), VARIANTS)
        for name, source in sources.items():
            manifest = json.loads((source / ".claude-plugin" / "plugin.json").read_text())
            self.assertEqual(manifest["name"], name)
            self.assertTrue((source / manifest["hooks"]).is_file())


if __name__ == "__main__":
    unittest.main()
