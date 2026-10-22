#!/bin/bash
set -e

echo "=== Building Docker images ==="
docker build -t cloudmesh-inventory:v2.0 .
docker build -t cmesh-frontend:v1.2 ./frontend

echo "=== Exporting images ==="
docker save -o inv.tar cloudmesh-inventory:v2.0
docker save -o fe.tar cmesh-frontend:v1.2

echo "=== Importing images into K3s local containerd ==="
sudo k3s ctr images import inv.tar
sudo k3s ctr images import fe.tar
rm -f inv.tar fe.tar

# Note for 3-node cluster: If pods are scheduled on worker nodes (cmlocal1, cmlocal2),
# the images must be available on those nodes as well. If not using a container registry,
# copy and import inv.tar / fe.tar on each worker node:
# scp inv.tar fe.tar user@cmlocal1:/tmp/ && ssh user@cmlocal1 'sudo k3s ctr images import /tmp/inv.tar && sudo k3s ctr images import /tmp/fe.tar && rm /tmp/*.tar'

echo "=== Applying Kubernetes manifests ==="
sudo kubectl apply -f cmesh.yaml

echo "=== Restarting deployments to pick up new images ==="
sudo kubectl rollout restart deployment/inventory-service -n cloudmesh
sudo kubectl rollout restart deployment/frontend-service -n cloudmesh

echo "=== Waiting for rollouts to finish ==="
sudo kubectl rollout status deployment/postgres -n cloudmesh --timeout=60s
sudo kubectl rollout status deployment/inventory-service -n cloudmesh --timeout=60s
sudo kubectl rollout status deployment/frontend-service -n cloudmesh --timeout=60s

echo "=== Cluster Status ==="
sudo kubectl get pods -n cloudmesh -o wide
