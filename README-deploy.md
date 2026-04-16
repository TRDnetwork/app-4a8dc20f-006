# TaskFlow Dark - Deployment Guide

TaskFlow Dark is a Supabase-backed task manager application with user authentication, real-time updates, and file attachments.

## Prerequisites

- Docker and Docker Compose (for containerized deployment)
- Node.js 20+ (for direct deployment)
- Supabase project with database schema deployed

## Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Required variables:
- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_ANON_KEY`: Your Supabase anonymous key
- `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase service role key (for admin operations)

## Deploy with Docker

1. Build the Docker image:
```bash
docker build -t taskflow-dark .
```

2. Run the container:
```bash
docker run -p 3000:3000 --env-file .env taskflow-dark
```

The app will be available at http://localhost:3000

## Deploy with Docker Compose

1. Start the application:
```bash
docker-compose up -d
```

2. View logs:
```bash
docker-compose logs -f
```

3. Stop the application:
```bash
docker-compose down
```

## Deploy to Railway

1. Install Railway CLI:
```bash
npm i -g @railway/cli
```

2. Link your project:
```bash
railway link
```

3. Set environment variables:
```bash
railway variables set SUPABASE_URL=your-url
railway variables set SUPABASE_ANON_KEY=your-key
railway variables set SUPABASE_SERVICE_ROLE_KEY=your-service-key
```

4. Deploy:
```bash
railway up
```

## Deploy to Render

1. Create a new Web Service on Render
2. Connect your GitHub repository
3. Set the following:
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`
4. Add environment variables in the Render dashboard
5. Deploy

## Database Migrations

The database schema is defined in `db/schema.sql`. To deploy to Supabase:

1. Install Supabase CLI:
```bash
npm install -g supabase
```

2. Link your project:
```bash
supabase link --project-ref your-project-ref
```

3. Run migrations:
```bash
supabase db push
```

4. Seed sample data (optional):
```bash
supabase db reset
```

## Health Checks

The application includes a health check endpoint:
- `GET /health` - Returns 200 OK when healthy

## Testing

Run tests before deployment:
```bash
npm test
```

## Troubleshooting

1. **Database connection issues**: Verify Supabase credentials and network connectivity
2. **Authentication errors**: Check RLS policies and user permissions
3. **Real-time not working**: Ensure tables are added to Supabase realtime publication
4. **Storage issues**: Verify storage bucket exists and policies are correct

## Monitoring

- Check application logs: `docker-compose logs app`
- Monitor health: `curl http://localhost:3000/health`
- Check Supabase dashboard for database metrics

## Security Notes

- Never commit `.env` files to version control
- Use strong secrets for all environment variables
- Enable SSL/TLS in production
- Regularly update dependencies
- Monitor for security vulnerabilities