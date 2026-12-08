#!/bin/bash

# LocalStack container name - update if different
CONTAINER_NAME="${LOCALSTACK_CONTAINER:-selectprism-localstack}"

# Helper function to run awslocal commands inside the container
awslocal() {
  docker exec "$CONTAINER_NAME" awslocal "$@"
}

echo "Initializing LocalStack resources for Questionify V2..."
echo "Using LocalStack container: $CONTAINER_NAME"

# Verify container is running
if ! docker ps --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
  echo "❌ Error: LocalStack container '$CONTAINER_NAME' is not running."
  echo "   Start it with: docker-compose up -d"
  exit 1
fi

echo "✅ LocalStack container is running"

# Create S3 bucket for file storage
awslocal s3 mb s3://questionify-files 2>/dev/null || echo "   (bucket may already exist)"
echo "✅ Created S3 bucket: questionify-files"

# ===========================================
# Dead Letter Queues (DLQs) - Create first
# ===========================================
echo "Creating Dead Letter Queues..."

awslocal sqs create-queue --queue-name generation-queue-dlq
awslocal sqs create-queue --queue-name file-generation-queue-dlq
awslocal sqs create-queue --queue-name research-requests-queue-dlq
awslocal sqs create-queue --queue-name question-generation-queue-dlq
awslocal sqs create-queue --queue-name judge-evaluation-queue-dlq
awslocal sqs create-queue --queue-name feedback-queue-dlq
awslocal sqs create-queue --queue-name approval-queue-dlq
awslocal sqs create-queue --queue-name user-update-queue-dlq

echo "✅ Created Dead Letter Queues"

# ===========================================
# Main SQS Queues with DLQ Redrive Policy
# ===========================================
echo "Creating main SQS queues with DLQ policies..."

# Helper to create queue (ignore if exists)
create_queue() {
  awslocal sqs create-queue "$@" 2>&1 | grep -v "QueueAlreadyExists" || true
}

# V1 Queues (existing)
create_queue --queue-name generation-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:generation-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "300"
}'

create_queue --queue-name file-generation-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:file-generation-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "300"
}'

# V2 Multi-Agent Queues
create_queue --queue-name research-requests-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:research-requests-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "300"
}'

create_queue --queue-name question-generation-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:question-generation-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "3600"
}'
# A generation run makes one AI call per question in a row, which can take far longer than 5 minutes.
# The message must stay hidden for the whole run, or another worker starts the same run again.
# set-queue-attributes also updates a queue that already exists (create_queue skips those).
awslocal sqs set-queue-attributes --queue-url "http://localhost:4566/000000000000/question-generation-queue" --attributes VisibilityTimeout=3600

create_queue --queue-name judge-evaluation-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:judge-evaluation-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "300"
}'

create_queue --queue-name feedback-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:feedback-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "300"
}'

create_queue --queue-name approval-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:approval-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "60"
}'

create_queue --queue-name user-update-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:user-update-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "300"
}'

echo "✅ Created main SQS queues with DLQ policies"

# ===========================================
# SNS Topics
# ===========================================
echo "Creating SNS topics..."

awslocal sns create-topic --name generation-events 2>/dev/null || true
awslocal sns create-topic --name agent-events 2>/dev/null || true

echo "✅ Created SNS topics"

# ===========================================
# SNS Subscriptions
# ===========================================
echo "Setting up SNS subscriptions..."

GENERATION_QUEUE_ARN=$(awslocal sqs get-queue-attributes \
  --queue-url http://localhost:4566/000000000000/generation-queue \
  --attribute-names QueueArn \
  --query 'Attributes.QueueArn' \
  --output text)

awslocal sns subscribe \
  --topic-arn arn:aws:sns:ap-south-1:000000000000:generation-events \
  --protocol sqs \
  --notification-endpoint $GENERATION_QUEUE_ARN

echo "✅ Subscribed generation-queue to generation-events topic"

# ===========================================
# Summary
# ===========================================
echo ""
echo "=========================================="
echo "LocalStack V2 initialization complete!"
echo "=========================================="
echo ""
echo "Queues created:"
awslocal sqs list-queues --query 'QueueUrls' --output table
echo ""
echo "Topics created:"
awslocal sns list-topics --query 'Topics' --output table
