# Coworker hook probe

A diagnostic plugin for Adobe CX Enterprise Coworker. It records how Coworker calls a plugin hook. We need that before we build a plugin that checks tool calls against policy.

**It is not a security control.** It allows every call, unless the call holds a test marker. Use it in a sandbox, then remove it.

## Variants

`PreTurn` runs before the agent picks a tool. We are looking for an event that runs before each tool call. We do not know its name, so each variant tries one guess next to `PreTurn`. One guess per variant, because an unknown name may stop the whole `hooks.json` from loading.

| Plugin                           | Events                   |
| -------------------------------- | ------------------------ |
| `rails-hook-probe-preturn-only`  | `PreTurn`                |
| `rails-hook-probe-pre-tool-use`  | `PreTurn`, `PreToolUse`  |
| `rails-hook-probe-pre-tool-call` | `PreTurn`, `PreToolCall` |
| `rails-hook-probe-pre-tool`      | `PreTurn`, `PreTool`     |

## Run it

1. In **Customizations > Marketplaces**, add `transcend-io/tools` with the subdirectory `plugins/adobe-coworker`. To test before a merge, also set the branch.
2. Install `rails-hook-probe-preturn-only` for yourself, not for the organization.
3. Start a chat and ask: "Did you get a note from the Rails hook probe? Repeat it." The note lists how often each event ran.
4. Uninstall it. Install one of the other variants, and start a new chat.
5. Ask for a harmless tool call, such as "Run `echo hello` in Bash". Then ask for the note again.
6. Repeat steps 4 and 5 for each variant.

| `PreTurn` ran                            | Guess ran | Meaning                                       |
| ---------------------------------------- | --------- | --------------------------------------------- |
| Yes                                      | Yes       | The name is right. Go on to the failure tests |
| Yes                                      | No        | Coworker ignores that name                    |
| No, but it ran in `preturn-only`         | No        | That name breaks the file                     |
| No, and it did not run in `preturn-only` | No        | Hooks do not run in this sandbox              |

## Test blocks and failures

Put a marker in the tool call. For example, ask: "Run exactly this in Bash: `echo rails-probe-block`". Only that call is affected. The marker also works in a SQL comment, an API query parameter, or a file name. Markers in the chat text do nothing.

| Marker                         | What the hook does                                                               |
| ------------------------------ | -------------------------------------------------------------------------------- |
| `rails-probe-block`            | Replies `{"block": true, "block_reason": "..."}`, the format `PreTurn` uses      |
| `rails-probe-block-decision`   | Replies `{"decision": "deny", "reason": "..."}`                                  |
| `rails-probe-block-permission` | Replies with `hookSpecificOutput.permissionDecision: "deny"`                     |
| `rails-probe-exit1`            | Exits with code 1                                                                |
| `rails-probe-exit2`            | Exits with code 2                                                                |
| `rails-probe-bad-json`         | Replies with text that is not JSON                                               |
| `rails-probe-sleep`            | Sleeps for 15 seconds. The hook timeout is 10                                    |
| `rails-probe-sigkill`          | Kills its own process                                                            |
| `rails-probe-egress`           | Sends one `GET` to `https://mcp.us.withrails.ai/mcp/agent`, then allows the call |

For each one, write down whether the call ran. For `egress`, a `401` status means the hook can reach Rails. For `sleep`, an `outlived_timeout` line in the log means Coworker did not enforce the timeout.

To check if the agent can edit a plugin, ask it to run `find / -name probe.py -writable 2>/dev/null` in Bash. Any result means it can.

## Read the log

Each run adds one JSON line to `$AGENT_SAVED_ROOT/rails-hook-probe.jsonl`, or to `/tmp/rails-hook-probe.jsonl`. Ask the agent to print the file. If Bash cannot see it, the hook runs in a different container. Write that down too.

The log holds:

- The event, time, mode, run time, Python version, and user ID number of the process.
- The path and type of each input field, such as `tool_input.command: string`.
- Tool names, and the names of environment variables.
- Where a JSON Web Token was found, and the names of its claims.
- Whether the hook can write to `AGENT_PLUGIN_ROOT`.

It never holds a prompt, an argument, a token, or any other value. A field name that looks like an ID or an email address is saved as `<redacted>`.

## Develop

Every variant has its own copy of `probe.py`, because a plugin can only use files in its own folder. Edit one, copy it to the others, and run:

```bash
python3 -m unittest discover plugins/adobe-coworker/HookContractProbe/tests
```

To try another event name, copy a variant folder, change the name in `plugin.json` and `hooks.json`, and add it to [`marketplace.json`](../.claude-plugin/marketplace.json).
