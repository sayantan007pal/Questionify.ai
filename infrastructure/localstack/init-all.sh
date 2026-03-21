#!/bin/bash

# Consolidated LocalStack initialization script
# Runs all V1, V2, and V3 infrastructure setup

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "=========================================="
echo "  Questionify LocalStack Full Setup"
echo "=========================================="
echo ""

# Run V1/V2 base infrastructure
echo "📦 Setting up V1/V2 infrastructure..."
bash "$SCRIPT_DIR/init-aws.sh"
if [ $? -ne 0 ]; then
  echo "❌ V1/V2 setup failed"
  exit 1
fi

echo ""
echo "📦 Setting up V3 Coding Agent infrastructure..."
bash "$SCRIPT_DIR/V3-init-aws.sh"
if [ $? -ne 0 ]; then
  echo "❌ V3 setup failed"
  exit 1
fi

echo ""
echo "=========================================="
echo "  ✅ All LocalStack infrastructure ready!"
echo "=========================================="
echo ""
echo "You can now start the workers with:"
echo "  cd backend && npm run worker:all"
