#!/bin/bash

# LocalStack container name - update if different
CONTAINER_NAME="${LOCALSTACK_CONTAINER:-selectprism-localstack}"

# Helper function to run awslocal commands inside the container
awslocal() {
  docker exec "$CONTAINER_NAME" awslocal "$@"
}

echo "Initializing LocalStack V3 Coding Question Agent Queues..."
echo "Using LocalStack container: $CONTAINER_NAME"

# Verify container is running
if ! docker ps --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
  echo "❌ Error: LocalStack container '$CONTAINER_NAME' is not running."
  echo "   Start it with: docker-compose up -d"
  exit 1
fi

echo "✅ LocalStack container is running"

# ===========================================
# V3 Coding Agent Dead Letter Queues (DLQs)
# ===========================================
echo "Creating V3 Dead Letter Queues..."

awslocal sqs create-queue --queue-name jd-analysis-queue-dlq
awslocal sqs create-queue --queue-name coding-research-queue-dlq
awslocal sqs create-queue --queue-name coding-question-gen-queue-dlq
awslocal sqs create-queue --queue-name coding-judge-queue-dlq
awslocal sqs create-queue --queue-name coding-feedback-queue-dlq
awslocal sqs create-queue --queue-name coding-approval-queue-dlq

echo "✅ Created V3 Dead Letter Queues"

# ===========================================
# V3 Coding Agent Main Queues
# ===========================================
echo "Creating V3 main SQS queues with DLQ policies..."

# Helper to create queue (ignore if exists)
create_queue() {
  awslocal sqs create-queue "$@" 2>&1 | grep -v "QueueAlreadyExists" || true
}

# JD Analysis Queue - receives JD analysis requests from API
create_queue --queue-name jd-analysis-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:jd-analysis-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "300"
}'

# Coding Research Queue - receives JD_ANALYSIS_COMPLETE, performs research
create_queue --queue-name coding-research-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:coding-research-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "300"
}'

# Coding Question Generation Queue - receives CODING_RESEARCH_COMPLETE
create_queue --queue-name coding-question-gen-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:coding-question-gen-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "3600"
}'
# A generation run makes one AI call per question in a row, which can take far longer than 5 minutes.
# The message must stay hidden for the whole run, or another worker starts the same run again.
# set-queue-attributes also updates a queue that already exists (create_queue skips those).
awslocal sqs set-queue-attributes --queue-url "http://localhost:4566/000000000000/coding-question-gen-queue" --attributes VisibilityTimeout=3600

# Coding Judge Queue - evaluates generated questions
create_queue --queue-name coding-judge-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:coding-judge-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "300"
}'

# Coding Feedback Queue - rejected questions sent back for regeneration
create_queue --queue-name coding-feedback-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:coding-feedback-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "300"
}'

# Coding Approval Queue - approved questions (final sink)
create_queue --queue-name coding-approval-queue --attributes '{
  "RedrivePolicy": "{\"deadLetterTargetArn\":\"arn:aws:sqs:ap-south-1:000000000000:coding-approval-queue-dlq\",\"maxReceiveCount\":\"5\"}",
  "VisibilityTimeout": "60"
}'

echo "✅ Created V3 main SQS queues"

# ===========================================
# Summary
# ===========================================
echo ""
echo "=========================================="
echo "LocalStack V3 Coding Question initialization complete!"
echo "=========================================="
echo ""
echo "V3 Queues created:"
echo "  - jd-analysis-queue (JD Analysis Agent input)"
echo "  - coding-research-queue (Coding Research Agent input)"
echo "  - coding-question-gen-queue (Coding Question Gen Agent input)"
echo "  - coding-judge-queue (Coding Judge Agent input)"
echo "  - coding-feedback-queue (Rejected questions for regeneration)"
echo "  - coding-approval-queue (Approved coding questions)"
echo ""
echo "Add to .env:"
echo "  SQS_JD_ANALYSIS_QUEUE_URL=http://localhost:4566/000000000000/jd-analysis-queue"
echo "  SQS_CODING_RESEARCH_QUEUE_URL=http://localhost:4566/000000000000/coding-research-queue"
echo "  SQS_CODING_QUESTION_GEN_QUEUE_URL=http://localhost:4566/000000000000/coding-question-gen-queue"
echo "  SQS_CODING_JUDGE_QUEUE_URL=http://localhost:4566/000000000000/coding-judge-queue"
echo "  SQS_CODING_FEEDBACK_QUEUE_URL=http://localhost:4566/000000000000/coding-feedback-queue"
echo "  SQS_CODING_APPROVAL_QUEUE_URL=http://localhost:4566/000000000000/coding-approval-queue"
