# Zoom Meeting Automation Tool - Docker Deployment

## Quick Start with Docker Compose

1. **Build and start the application:**
```bash
docker-compose up --build
```

2. **Access the application:**
- Open your browser to `http://localhost:5000`
- The application will be ready with PostgreSQL database

## Manual Docker Build

1. **Build the Docker image:**
```bash
docker build -t zoom-automation .
```

2. **Run with external database:**
```bash
docker run -p 5000:5000 \
  -e DATABASE_URL="postgresql://user:password@host:5432/zoom_automation" \
  zoom-automation
```

## Environment Variables

Required environment variables:
- `DATABASE_URL`: PostgreSQL connection string
- `NODE_ENV`: Set to "production" for production deployment

Optional environment variables:
- `PUPPETEER_EXECUTABLE_PATH`: Path to Chrome/Chromium binary (default: /usr/bin/chromium)
- `PUPPETEER_SKIP_CHROMIUM_DOWNLOAD`: Set to "true" to use system Chrome

## System Requirements

- Docker 20.10+
- Docker Compose 1.29+
- 2GB RAM minimum (4GB recommended for multiple participants)
- 1GB storage space

## Production Deployment

For production deployment, update the `docker-compose.yml`:

1. Change PostgreSQL password
2. Set up proper volumes for data persistence
3. Configure reverse proxy (nginx) for SSL
4. Set resource limits for containers

## Troubleshooting

- If Chrome/Chromium fails to start, ensure the container has sufficient shared memory
- For ARM64 systems, you may need to modify the Dockerfile to use ARM64 compatible packages
- Check container logs: `docker-compose logs zoom-automation`