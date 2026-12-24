/**
 * Expected number of unique tools the umbrella registry serves (including experimental).
 * Update when a tool name is added or removed. Registry registration may be lower when
 * `experimental: true` tools are omitted (see `shouldRegisterTool`). Audit event tools are
 * defined in every domain package but registered once, as the Admin variant, so they count
 * once here regardless of how many servers define them.
 */
export const EXPECTED_UMBRELLA_TOOL_COUNT = 137;
