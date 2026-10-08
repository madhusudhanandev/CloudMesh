docker build -t inventory-service:v1.1 .
docker save -o inv.tar inventory-service:v1.1
sudo k3s ctr images import inv.tar
sudo kubectl apply -f cmesh.yaml
# sudo kubectl rollout restart deployment inventory-service -n cloudmesh