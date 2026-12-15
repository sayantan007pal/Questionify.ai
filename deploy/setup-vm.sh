#!/usr/bin/env bash
# One-time setup of a fresh Ubuntu 24.04 VM (Oracle Cloud, ARM or x86). Run it as the default "ubuntu" user:
#   curl -fsSL https://raw.githubusercontent.com/sayantan007pal/Questionify.ai/main/deploy/setup-vm.sh | bash
# Safe to run again.
set -euo pipefail
REPO=${REPO:-https://github.com/sayantan007pal/Questionify.ai.git}
DIR=$HOME/questionify
export DEBIAN_FRONTEND=noninteractive

sudo apt-get update -q
sudo apt-get install -yq git iptables-persistent

# Oracle's Ubuntu images block every port except SSH inside the VM too, not only in the cloud console.
# Saved before Docker is installed, so Docker's own rules are not frozen into the saved set.
for rule in "-p tcp --dport 80" "-p tcp --dport 443" "-p udp --dport 443"; do
  # shellcheck disable=SC2086
  sudo iptables -C INPUT $rule -j ACCEPT 2>/dev/null || sudo iptables -I INPUT $rule -j ACCEPT
done
sudo netfilter-persistent save

sudo apt-get install -yq docker.io docker-compose-v2 docker-buildx
sudo systemctl enable --now docker
sudo usermod -aG docker "$USER"

# 2 GB of swap, so building the images cannot run out of memory
if ! sudo swapon --show | grep -q /swapfile; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
fi

[ -d "$DIR/.git" ] || git clone -q "$REPO" "$DIR"
echo "Done. Log out and log in again so your user can run docker."
