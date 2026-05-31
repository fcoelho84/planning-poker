output "alb_dns_name" {
  value       = module.alb.alb_dns_name
  description = "Application Load Balancer DNS name"
}

output "redis_url" {
  value       = module.elasticache.redis_url
  description = "Redis connection URL (internal)"
  sensitive   = true
}

output "backend_ecr_url" {
  value       = module.ecr.backend_repository_url
  description = "Backend ECR repository URL"
}

output "frontend_ecr_url" {
  value       = module.ecr.frontend_repository_url
  description = "Frontend ECR repository URL"
}
