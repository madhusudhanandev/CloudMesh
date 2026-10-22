docker build -t cloudmesh-inventory:v2.0 . 
docker build -t cmesh-frontend:v1.2 ./frontend 

docker save -o inv.tar cloudmesh-inventory:v2.0
docker save -o fe.tar cmesh-frontend:v1.2

sudo k3s ctr images import inv.tar
sudo k3s ctr images import fe.tar

sudo kubectl apply -f cmesh.yaml
# sudo kubectl rollout restart deployment inventory-service -n cloudmesh