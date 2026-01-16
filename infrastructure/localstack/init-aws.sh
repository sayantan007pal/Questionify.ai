#!/bin/bash

echo "Initializing LocalStack resources for Questionify V2..."

# Create S3 bucket for file storage
awslocal s3 mb s3://questionify-files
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

# V1 Queues (existing)
awslocal sqs create-queue --queue-name generation-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:generation-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "300"
}'

awslocal sqs create-queue --queue-name file-generation-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:file-generation-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "300"
}'

# V2 Multi-Agent Queues
awslocal sqs create-queue --queue-name research-requests-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:research-requests-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "300"
}'

awslocal sqs create-queue --queue-name question-generation-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:question-generation-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "300"
}'

awslocal sqs create-queue --queue-name judge-evaluation-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:judge-evaluation-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "300"
}'

awslocal sqs create-queue --queue-name feedback-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:feedback-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "300"
}'

awslocal sqs create-queue --queue-name approval-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:approval-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "60"
}'

awslocal sqs create-queue --queue-name user-update-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:user-update-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "300"
}'

echo "✅ Created main SQS queues with DLQ policies"

# ===========================================
# SNS Topics
# ===========================================
echo "Creating SNS topics..."

awslocal sns create-topic --name generation-events
awslocal sns create-topic --name agent-events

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
