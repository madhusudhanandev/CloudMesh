docker build -t inventory-service:v1.2 .                                                    
docker build -t cmesh-frontend:v1.0 ./frontend 

docker save -o inv.tar inventory-service:v1.2
docker save -o fe.tar cloudmesh-frontend:v1.0

sudo k3s ctr images import inv.tar
sudo k3s ctr images import fe.tar

sudo kubectl apply -f cmesh.yaml
# sudo kubectl rollout restart deployment inventory-service -n cloudmesh