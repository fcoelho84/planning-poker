variable "aws_region" {
  type        = string
  description = "AWS region"
}

variable "environment" {
  type        = string
  description = "Environment name (dev or prod)"
}

variable "vpc_cidr" {
  type        = string
  description = "VPC CIDR block"
}

variable "redis_node_type" {
  type        = string
  description = "ElastiCache node type"
}

variable "cors_origin" {
  type        = string
  description = "Allowed CORS origin for backend"
}

variable "roll_animation_ms" {
  type        = number
  description = "Roll animation duration in milliseconds"
}

variable "max_users" {
  type        = number
  description = "Maximum users per room"
}

variable "max_username_length" {
  type        = number
  description = "Maximum username length"
}

variable "socket_path" {
  type        = string
  description = "Socket.IO path"
}

variable "backend_cpu" {
  type        = number
  description = "Backend task CPU units"
}

variable "backend_memory" {
  type        = number
  description = "Backend task memory (MB)"
}

variable "frontend_cpu" {
  type        = number
  description = "Frontend task CPU units"
}

variable "frontend_memory" {
  type        = number
  description = "Frontend task memory (MB)"
}
