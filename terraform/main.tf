terraform {
  required_version = ">= 1.5.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

module "vpc" {
  source = "./modules/vpc"

  environment = var.environment
  vpc_cidr    = var.vpc_cidr
}

module "ecr" {
  source = "./modules/ecr"

  environment = var.environment
}

module "elasticache" {
  source = "./modules/elasticache"

  environment         = var.environment
  vpc_id              = module.vpc.vpc_id
  private_subnet_ids  = module.vpc.private_subnet_ids
  redis_node_type     = var.redis_node_type
}

module "alb" {
  source = "./modules/alb"

  environment        = var.environment
  vpc_id             = module.vpc.vpc_id
  public_subnet_ids  = module.vpc.public_subnet_ids
}

module "ecs" {
  source = "./modules/ecs"

  environment           = var.environment
  vpc_id                = module.vpc.vpc_id
  private_subnet_ids    = module.vpc.private_subnet_ids
  alb_security_group_id = module.alb.security_group_id
  target_group_arn      = module.alb.target_group_arn
  backend_image         = "${module.ecr.backend_repository_url}:latest"
  frontend_image        = "${module.ecr.frontend_repository_url}:latest"
  redis_url             = module.elasticache.redis_url
  cors_origin           = var.cors_origin
  roll_animation_ms     = var.roll_animation_ms
  max_users             = var.max_users
  max_username_length   = var.max_username_length
  socket_path           = var.socket_path
  backend_cpu           = var.backend_cpu
  backend_memory        = var.backend_memory
  frontend_cpu          = var.frontend_cpu
  frontend_memory       = var.frontend_memory
}
