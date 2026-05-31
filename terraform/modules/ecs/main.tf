variable "environment" { type = string }
variable "vpc_id" { type = string }
variable "private_subnet_ids" { type = list(string) }
variable "alb_security_group_id" { type = string }
variable "target_group_arn" { type = string }
variable "backend_image" { type = string }
variable "frontend_image" { type = string }
variable "redis_url" { type = string }
variable "cors_origin" { type = string }
variable "roll_animation_ms" { type = number }
variable "max_users" { type = number }
variable "max_username_length" { type = number }
variable "socket_path" { type = string }
variable "backend_cpu" { type = number }
variable "backend_memory" { type = number }
variable "frontend_cpu" { type = number }
variable "frontend_memory" { type = number }

resource "aws_ecs_cluster" "main" {
  name = "scrumpoker-${var.environment}"
}

resource "aws_ecs_task_definition" "backend" {
  family                   = "scrumpoker-${var.environment}-backend"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = var.backend_cpu
  memory                   = var.backend_memory

  container_definitions = jsonencode([
    {
      name  = "backend"
      image = var.backend_image
      portMappings = [{ containerPort = 3001, hostPort = 3001 }]
      environment = [
        { name = "NODE_ENV", value = "production" },
        { name = "PORT", value = "3001" },
        { name = "REDIS_URL", value = var.redis_url },
        { name = "CORS_ORIGIN", value = var.cors_origin },
        { name = "ROLL_ANIMATION_MS", value = tostring(var.roll_animation_ms) },
        { name = "MAX_USERS", value = tostring(var.max_users) },
        { name = "MAX_USERNAME_LENGTH", value = tostring(var.max_username_length) },
        { name = "SOCKET_PATH", value = var.socket_path },
      ]
      essential = true
    }
  ])
}

resource "aws_ecs_task_definition" "frontend" {
  family                   = "scrumpoker-${var.environment}-frontend"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = var.frontend_cpu
  memory                   = var.frontend_memory

  container_definitions = jsonencode([
    {
      name  = "frontend"
      image = var.frontend_image
      portMappings = [{ containerPort = 80, hostPort = 80 }]
      essential = true
    }
  ])
}

resource "aws_ecs_service" "backend" {
  name            = "scrumpoker-${var.environment}-backend"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.backend.arn
  desired_count   = 1
  launch_type     = "FARGATE"

  network_configuration {
    subnets          = var.private_subnet_ids
    security_groups  = [var.alb_security_group_id]
    assign_public_ip = false
  }
}

resource "aws_ecs_service" "frontend" {
  name            = "scrumpoker-${var.environment}-frontend"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.frontend.arn
  desired_count   = 1
  launch_type     = "FARGATE"

  network_configuration {
    subnets          = var.private_subnet_ids
    security_groups  = [var.alb_security_group_id]
    assign_public_ip = false
  }

  load_balancer {
    target_group_arn = var.target_group_arn
    container_name   = "frontend"
    container_port   = 80
  }
}
