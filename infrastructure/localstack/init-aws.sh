#!/bin/bash

echo "Initializing LocalStack resources..."

# Create S3 bucket for file storage
awslocal s3 mb s3://questionify-files
echo "✅ Created S3 bucket: questionify-files"

# Create SQS queues for async processing
awslocal sqs create-queue --queue-name generation-queue
awslocal sqs create-queue --queue-name file-generation-queue
echo "✅ Created SQS queues"

# Create SNS topic for events
awslocal sns create-topic --name generation-events
echo "✅ Created SNS topic: generation-events"

# Subscribe SQS to SNS for event-driven processing
QUEUE_ARN=$(awslocal sqs get-queue-attributes --queue-url http://localhost:4566/000000000000/generation-queue --attribute-names QueueArn --query 'Attributes.QueueArn' --output text)
awslocal sns subscribe --topic-arn arn:aws:sns:us-east-1:000000000000:generation-events --protocol sqs --notification-endpoint $QUEUE_ARN
echo "✅ Subscribed generation-queue to generation-events topic"

echo "LocalStack initialization complete!"
