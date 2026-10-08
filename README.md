# CloudMesh

## Setup

Install Tailscale on both nodes and connect to the same tailnet.

Set up a K3s control node and an agent.

```sh
docker build -t inventory-service:v1 .
docker save -o inv.tar inventory-service:v1
sudo k3s ctr images import inv.tar

sudo kubectl apply -f cmesh.yaml
sudo kubectl apply -f ing.yaml
```

```sh
sudo kubectl rollout status deployment/inventory-service -n cloudmesh
sudo kubectl get pods -n cloudmesh -o wide
```
