variable "environment" { type = string }

resource "aws_ecr_repository" "backend" {
  name = "scrumpoker-${var.environment}-backend"
}

resource "aws_ecr_repository" "frontend" {
  name = "scrumpoker-${var.environment}-frontend"
}

output "backend_repository_url" { value = aws_ecr_repository.backend.repository_url }
output "frontend_repository_url" { value = aws_ecr_repository.frontend.repository_url }
