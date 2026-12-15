#!/usr/bin/env bash
# Dumps the MongoDB database and uploads it to the storage bucket under backups/.
# Runs on the VM (its IP is the one Atlas allows); the Backup workflow calls it every night.
set -euo pipefail
cd "$(dirname "$0")"
key="backups/mongodb-$(date -u +%Y-%m-%dT%H%MZ).archive.gz"

docker run --rm --env-file .env mongo:7 \
  sh -c 'exec mongodump --uri="$MONGODB_URI" --archive --gzip --quiet' |
docker run --rm -i --env-file .env --entrypoint sh \
  -e KEY="$key" \
  -e AWS_REQUEST_CHECKSUM_CALCULATION=when_required -e AWS_RESPONSE_CHECKSUM_VALIDATION=when_required \
  amazon/aws-cli -c 'exec aws s3 cp - "s3://$S3_BUCKET_NAME/$KEY" --endpoint-url "$S3_ENDPOINT" --region "$AWS_REGION" --only-show-errors'

echo "Uploaded $key"
