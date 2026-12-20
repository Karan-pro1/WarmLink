#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export AWS_PAGER="" AWS_REGION=ap-south-1 AWS_DEFAULT_REGION=ap-south-1
stack=warmlink-pilot
account=$(aws sts get-caller-identity --query Account --output text)
bucket="warmlink-pilot-$account-$AWS_REGION"
echo "AWS account $account, Mumbai. This creates billable resources and a public login page."
read -rp "Type DEPLOY to proceed: " answer
[[ $answer = DEPLOY ]] || exit 1
aws cloudformation validate-template --template-body file://template.yaml >/dev/null
if ! aws s3api head-bucket --bucket "$bucket" --expected-bucket-owner "$account" 2>/dev/null; then
  aws s3api create-bucket --bucket "$bucket" --create-bucket-configuration LocationConstraint="$AWS_REGION"
  aws s3api put-bucket-tagging --bucket "$bucket" --tagging 'TagSet=[{Key=WarmLinkPurpose,Value=PilotArtifacts}]'
  aws s3api put-public-access-block --bucket "$bucket" --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
fi
[[ "$(aws s3api get-bucket-tagging --bucket "$bucket" --query "TagSet[?Key=='WarmLinkPurpose'].Value | [0]" --output text)" = PilotArtifacts ]] || { echo "Unexpected bucket, stopping."; exit 1; }
aws cloudformation package --template-file template.yaml --s3-bucket "$bucket" --s3-prefix lambda --output-template-file packaged.yaml
aws cloudformation deploy --stack-name "$stack" --template-file packaged.yaml --capabilities CAPABILITY_IAM --no-fail-on-empty-changeset
aws cloudformation describe-stacks --stack-name "$stack" --query 'Stacks[0].Outputs' --output json > outputs.json
jq 'map({key:.OutputKey,value:.OutputValue})|from_entries|{Api,Domain,ClientId}' outputs.json > web/config.json
output(){ jq -er --arg k "$1" '.[]|select(.OutputKey==$k)|.OutputValue' outputs.json; }
app=$(output App)
api=$(output Api)
status=$(curl -sS -o /dev/null -w '%{http_code}' "$api/api")
[[ $status = 401 ]] || { echo "Expected anonymous API rejection (401), got $status. Retry after propagation."; exit 1; }
python3 -m zipfile -c site.zip web/index.html web/login.js web/dashboard.js web/config.json web/assets
deployment=$(aws amplify create-deployment --app-id "$app" --branch-name main --output json)
job=$(jq -er .jobId <<< "$deployment")
curl -fsS --upload-file site.zip "$(jq -er .zipUploadUrl <<< "$deployment")"
aws amplify start-deployment --app-id "$app" --branch-name main --job-id "$job" >/dev/null
for i in {1..60}; do
  status=$(aws amplify get-job --app-id "$app" --branch-name main --job-id "$job" --query job.summary.status --output text)
  case "$status" in
    SUCCEED) echo "Site: $(output Site)"; echo "Next: bash invite.sh"; exit 0;;
    FAILED|CANCELLED) echo "Check Amplify job $job"; exit 1;;
  esac
  sleep 5
done
echo "Check job $job in Amplify before inviting users."
exit 1
