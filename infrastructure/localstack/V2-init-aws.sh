#!/bin/bash

# LocalStack container name - update if different
CONTAINER_NAME="${LOCALSTACK_CONTAINER:-selectprism-localstack}"

# Helper function to run awslocal commands inside the container
awslocal() {
  docker exec "$CONTAINER_NAME" awslocal "$@"
}

echo "Initializing LocalStack V2 Multi-Agent Queues..."
echo "Using LocalStack container: $CONTAINER_NAME"

# Verify container is running
if ! docker ps --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
  echo "❌ Error: LocalStack container '$CONTAINER_NAME' is not running."
  echo "   Start it with: docker-compose up -d"
  exit 1
fi

echo "✅ LocalStack container is running"

# ===========================================
# V2 Multi-Agent Dead Letter Queues (DLQs)
# ===========================================
echo "Creating V2 Dead Letter Queues..."

awslocal sqs create-queue --queue-name research-requests-queue-dlq
awslocal sqs create-queue --queue-name question-generation-queue-dlq
awslocal sqs create-queue --queue-name judge-evaluation-queue-dlq
awslocal sqs create-queue --queue-name feedback-queue-dlq
awslocal sqs create-queue --queue-name approval-queue-dlq
awslocal sqs create-queue --queue-name user-update-queue-dlq

echo "✅ Created V2 Dead Letter Queues"

# ===========================================
# V2 Multi-Agent Main Queues
# ===========================================
echo "Creating V2 main SQS queues with DLQ policies..."

# Helper to create queue (ignore if exists)
create_queue() {
  awslocal sqs create-queue "$@" 2>&1 | grep -v "QueueAlreadyExists" || true
}

# Research Agent Queue - receives research requests, publishes to question-generation-queue
create_queue --queue-name research-requests-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:research-requests-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "300"
}'

# Question Generation Agent Queue - receives research results, generates questions
create_queue --queue-name question-generation-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:question-generation-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "3600"
}'
# A generation run makes one AI call per question in a row, which can take far longer than 5 minutes.
# The message must stay hidden for the whole run, or another worker starts the same run again.
# set-queue-attributes also updates a queue that already exists (create_queue skips those).
awslocal sqs set-queue-attributes --queue-url "http://localhost:4566/000000000000/question-generation-queue" --attributes VisibilityTimeout=3600

# Judge Agent Queue - evaluates questions for quality
create_queue --queue-name judge-evaluation-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:judge-evaluation-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "300"
}'

# Feedback Queue - rejected questions sent back for regeneration
create_queue --queue-name feedback-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:feedback-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "300"
}'

# Approval Queue - approved questions ready for final processing
create_queue --queue-name approval-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:approval-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "60"
}'

# User Update Queue - notifications to frontend
create_queue --queue-name user-update-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:user-update-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "300"
}'

echo "✅ Created V2 main SQS queues"

# ===========================================
# V2 SNS Topic for Agent Events
# ===========================================
echo "Creating V2 SNS topic..."

awslocal sns create-topic --name agent-events 2>/dev/null || true

echo "✅ Created agent-events SNS topic"

# ===========================================
# Summary
# ===========================================
echo ""
echo "=========================================="
echo "LocalStack V2 Multi-Agent initialization complete!"
echo "=========================================="
echo ""
echo "V2 Queues created:"
echo "  - research-requests-queue (Research Agent input)"
echo "  - question-generation-queue (Question Gen Agent input)"
echo "  - judge-evaluation-queue (Judge Agent input)"
echo "  - feedback-queue (Rejected questions for regeneration)"
echo "  - approval-queue (Approved questions)"
echo "  - user-update-queue (Frontend notifications)"
echo ""
echo "Environment variables needed in .env:"
echo "  SQS_RESEARCH_QUEUE_URL=http://localhost:4566/000000000000/research-requests-queue"
echo "  SQS_QUESTION_GEN_QUEUE_URL=http://localhost:4566/000000000000/question-generation-queue"
echo "  SQS_JUDGE_QUEUE_URL=http://localhost:4566/000000000000/judge-evaluation-queue"
echo "  SQS_FEEDBACK_QUEUE_URL=http://localhost:4566/000000000000/feedback-queue"
echo "  SQS_APPROVAL_QUEUE_URL=http://localhost:4566/000000000000/approval-queue"
