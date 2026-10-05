docker build -t inventory-service:v1 .
docker save -o inv.tar inventory-service:v1
sudo k3s ctr images import inv.tar
sudo kubectl rollout restart deployment inventory-service -n cloudmesh