export default `#### Run Web Auditor tests

\`\`\`sh
transcend auditor test --file ./transcend.yml
\`\`\`

Define tests under \`web-auditor-tests\` in transcend.yml. Each entry names a URL to scan and may carry \`assertions\` that the run must satisfy. This command runs every entry (or only the ones named by \`--title\`), waits for each run to finish, and checks the assertions against the failing findings. A test with a \`schedule\` block also syncs to a Web Auditor schedule on \`inventory push\`; a test without one only runs here.

One summary line prints per test, with a link to the run in the Admin Dashboard and the reasons any assertions failed. The command exits non-zero when any test fails or errors, so CI can gate on audit results. Pass \`--reportFile\` to write a JSON report with per-test outcomes and failing finding counts by class and severity. Pass \`--concurrency\` to change how many runs proceed at once (default 3) and \`--timeoutMinutes\` to change how long to wait for one run (default 10).
`;
