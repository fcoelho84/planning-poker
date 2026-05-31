terraform {
  required_version = ">= 1.5.0"
}

module "scrumpoker" {
  source = "../../"

  aws_region          = var.aws_region
  environment         = "prod"
  vpc_cidr            = var.vpc_cidr
  redis_node_type     = var.redis_node_type
  cors_origin         = var.cors_origin
  roll_animation_ms   = var.roll_animation_ms
  max_users           = var.max_users
  max_username_length = var.max_username_length
  socket_path         = var.socket_path
  backend_cpu         = var.backend_cpu
  backend_memory      = var.backend_memory
  frontend_cpu        = var.frontend_cpu
  frontend_memory     = var.frontend_memory
}
