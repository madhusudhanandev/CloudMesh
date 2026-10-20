# CloudMesh

## Setup

Install Tailscale on both nodes and connect to the same tailnet.

Set up a K3s control node and an agent.

```sh
docker build -t inventory-service:v1.2 .                                                    
docker build -t cmesh-frontend:v1.0 ./frontend 

docker save -o inv.tar inventory-service:v1.2
docker save -o fe.tar cmesh-frontend:v1.0

sudo k3s ctr images import inv.tar
sudo k3s ctr images import fe.tar

sudo kubectl apply -f cmesh.yaml
# sudo kubectl apply -f ing.yaml
```

```sh
kubectl rollout status deployment/inventory-service -n cloudmesh
kubectl rollout status deployment/frontend-service -n cloudmesh

kubectl get pods -n cloudmesh -o wide
```
