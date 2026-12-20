#!/usr/bin/env bash
set -euo pipefail
export AWS_PAGER="" AWS_REGION=ap-south-1 AWS_DEFAULT_REGION=ap-south-1
account=$(aws sts get-caller-identity --query Account --output text)
bucket="warmlink-pilot-$account-$AWS_REGION"
echo "This deletes the warmlink-pilot stack in $account including ALL pilot accounts, inventory and hosting."
echo "It also deletes the dedicated lambda/ deployment artifacts in $bucket."
read -rp 'Type DELETE-PILOT to proceed: ' answer
[[ $answer = DELETE-PILOT ]] || exit 1
aws cloudformation delete-stack --stack-name warmlink-pilot
aws cloudformation wait stack-delete-complete --stack-name warmlink-pilot
aws s3api head-bucket --bucket "$bucket" --expected-bucket-owner "$account"
[[ "$(aws s3api get-bucket-tagging --bucket "$bucket" --query "TagSet[?Key=='WarmLinkPurpose'].Value | [0]" --output text)" = PilotArtifacts ]] || { echo "Unexpected bucket, stopping."; exit 1; }
aws s3 rm "s3://$bucket/lambda/" --recursive
aws s3api delete-bucket --bucket "$bucket" --expected-bucket-owner "$account"
