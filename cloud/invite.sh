#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export AWS_PAGER="" AWS_REGION=ap-south-1 AWS_DEFAULT_REGION=ap-south-1
pool=$(aws cloudformation describe-stacks --stack-name warmlink-pilot --query "Stacks[0].Outputs[?OutputKey=='PoolId'].OutputValue" --output text)
read -rp 'Choose one exact username (Karan, Vansh, Dhruv, Satyam, Desk, Donor): ' name
case "$name" in Karan|Vansh|Dhruv|Satyam|Desk|Donor) ;; *) echo "Unknown account"; exit 1;; esac
read -rp 'Invitation email: ' address
[[ "$address" =~ ^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+[.][a-zA-Z]+$ ]] || exit 1
read -rp "Send $name invitation to $address? Type SEND: " answer
[[ $answer = SEND ]] || exit 1
aws cognito-idp admin-create-user --user-pool-id "$pool" --username "$name" --user-attributes "Name=email,Value=$address" --desired-delivery-mediums EMAIL --query User.Username
