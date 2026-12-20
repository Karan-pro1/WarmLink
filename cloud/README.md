# WarmLink AWS pilot

## Launch from a browser

1. Use an AWS account you are authorized to deploy into. Choose a non-root identity with CloudShell and deployment permissions for CloudFormation, IAM role creation and passing, S3, Amplify, Cognito, API Gateway, Lambda, CloudWatch Logs and DynamoDB. Ask your account administrator if a lab blocks these. Never paste AWS keys, passwords, codes or invitations into chat or Git.
2. In Billing and Cost Management, set a budget alert before deployment. AWS may charge for these resources. An alert does not stop spending. The scripts use Mumbai (ap-south-1), the stack warmlink-pilot and a dedicated private S3 deployment bucket. Use a fresh pilot environment. Running deploy again updates this same stack.
3. Open https://ap-south-1.console.aws.amazon.com/cloudshell/home?region=ap-south-1 and wait for the terminal. In Actions choose Upload file. Select WarmLink-AWS.zip from the repository root. This package already includes Cedar. No GitHub authorization, local AWS CLI or npm install is needed.
4. In CloudShell run these commands. Check the displayed account before typing DEPLOY.

```bash
cd ~
unzip -o WarmLink-AWS.zip -d warmlink-release
cd warmlink-release
bash deploy.sh
```

5. Wait for the Site URL and a successful Amplify job. The script checks that anonymous API reads receive 401. If a browser shows a domain error just after creation, allow time for DNS and Cognito to propagate. Use the exact HTTPS address printed, including the main subdomain.
6. Run the following once for each required account. You choose the recipient and explicitly confirm each email. Use the exact username and a team-controlled email address.

```bash
bash invite.sh
```

Start with Karan and Desk. Add Vansh for competing claims and Donor to demonstrate donation receipts. Dhruv and Satyam are also supported. Each invitation has a temporary password. Click Sign in with Cognito on the site, use the case-sensitive username and temporary password, then set a personal password. Use separate browser profiles or devices for each participant. Each session uses a Cognito access token kept in memory. Reloading requires signing in again. Use Sign out when finished.

## Live acceptance test before recording

- On a fresh stack Karan and Vansh should each see 30 available blankets. Open Pickups on both phones and claim the same bundle before the next refresh. Only one should own it. The other session sees a conflict or the existing reservation. Visible tabs refresh every five seconds.
- The winner opens My pickups and selects Picked up. Note the actual destination. Desk opens Shelter requests, sets that destination to 0 and selects Update. The volunteer redirects from the dashboard and reports the drop-off in My pickups.
- Desk opens Confirm deliveries. Verify that Delivered is zero until confirmation and then increases to five in both sessions. If another change occurred, review the updated board before retrying.
- Donor can record ten blankets at MP Nagar with an alias. Verify that another device sees two new bundles. Reload and sign in again to check persistence.
- Capture the real two-device workflow. Show the CloudFormation resources and Cedar rules briefly, masking account details. Use the public demo for judges without credentials. Only describe a live deployment after these checks pass.

## Troubleshooting

Run these commands from the extracted directory. Share only redacted failure messages.

```bash
export AWS_DEFAULT_REGION=ap-south-1
aws cloudformation describe-stack-events --stack-name warmlink-pilot --query "StackEvents[?ResourceStatus=='CREATE_FAILED' || ResourceStatus=='UPDATE_FAILED'].[LogicalResourceId,ResourceStatusReason]" --output table
aws cloudformation describe-stacks --stack-name warmlink-pilot --query 'Stacks[0].Outputs' --output table
```

If you see AccessDenied, request the missing permissions from the account owner. If the stack is healthy but hosting failed, rerun bash deploy.sh. A failed initial stack in ROLLBACK_COMPLETE must be reviewed and deleted before creating the same stack again. Do not delete a stack with data you need. For a 403 check exact account capitalization and that the browser used the new site. Never disable the authorizer for troubleshooting.

## Costs and cleanup

Keep the site available for judging only as long as intended. When the pilot is over, save any required evidence first. From CloudShell run the following only when ready to permanently remove this pilot, including its users, data, logs, hosting and dedicated deployment artifacts.

```bash
cd ~/warmlink-release
bash cleanup.sh
```

Check the account, then type DELETE-PILOT. Verify in CloudFormation and S3 that deletion completed and review billing. The uploaded archive and extracted files remain in your CloudShell home directory.

## Engineering notes

- Amplify serves a separate static build. Cognito hosted sign-in uses authorization code with PKCE. The HTTP API checks the issuer, audience and openid scope. Lambda checks access-token type and client ID, ignores submitted identities and uses the fixed Cognito username. Cedar evaluates individual actions. The role list is fixed and self-registration is disabled.
- Lambda uses the Node.js 22 runtime AWS SDK and bundled Cedar WASM. The execution role grants GetItem and PutItem on the pilot table. Strongly consistent reads and conditional writes protect a single versioned board. A stale command returns 409 and the current snapshot. The first successful change persists the seeded board. The replay runs separately.
- This is a small, shared simulation. All six accounts can read the board and aliases. Desk covers every shelter. There is no independent handoff evidence, granular shelter membership, durable audit trail, automatic backup or multi-region recovery. The board has a 340 KB safety limit. Closing a request does not verify physical returns. Use fictional data. The cloud build uses selectable coordinate markers without a third-party map script, plus Open-Meteo weather with sample fallback.
- To rebuild from the repository root run npm ci, npm test, node cloud/build.js and python cloud/package_release.py. For the optional simulated browser test, make Playwright available to Node and run node cloud/smoke.cjs. Set CHROME_PATH to an installed Chrome executable if needed. The fixture simulates Cognito and persistence. It does not call AWS.
