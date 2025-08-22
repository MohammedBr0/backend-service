import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import swaggerUi from 'swagger-ui-express';
import { specs } from './config/swagger';
import routes from './routes';
import { AppError } from './utils/AppError';
import prisma from './lib/prisma';
// Subdomain routing disabled per request
// Subdomain middleware deleted

// Load environment variables
dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Multi-tenant middleware for subdomain routing (disabled)
// app.use(multiTenantMiddleware);
// app.use(subdomainRedirectMiddleware);

// Swagger documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));
app.get('/swagger.json', (_req, res) => {
	res.setHeader('Content-Type', 'application/json');
	res.send(specs);
});

// API routes
app.use('/', routes);

// Convenience redirect: if someone hits backend /kyc/verify, forward to FRONTEND_URL
app.get('/kyc/verify/:sessionId', (req, res) => {
	const frontend = process.env.FRONTEND_URL || 'http://localhost:3000';
	const { sessionId } = req.params as { sessionId: string };
	const token = typeof req.query.token === 'string' ? req.query.token : '';
	const target = `${frontend}/kyc/verify/${encodeURIComponent(sessionId)}${token ? `?token=${encodeURIComponent(token)}` : ''}`;
	return res.redirect(302, target);
});

// Error handling middleware
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
	console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err.message, err.stack);
	
	if (err instanceof AppError) {
		res.status(err.statusCode).json({ 
			error: err.message, 
			code: err.code 
		});
	} else {
		res.status(500).json({ 
			error: 'Internal server error',
			message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
		});
	}
});

// 404 handler
app.use('*', (req, res) => {
	res.status(404).json({ 
		error: 'Route not found',
		path: req.originalUrl 
	});
});

// Graceful shutdown
process.on('SIGTERM', async () => {
	console.log('SIGTERM received, shutting down gracefully');
	await prisma.$disconnect();
	process.exit(0);
});

process.on('SIGINT', async () => {
	console.log('SIGINT received, shutting down gracefully');
	await prisma.$disconnect();
	process.exit(0);
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
	console.log(`🚀 Server running on port ${PORT}`);
	console.log(`📚 API Documentation available at http://localhost:${PORT}/api-docs`);
	console.log(`🧾 Swagger JSON available at http://localhost:${PORT}/swagger.json`);
	console.log(`🏥 Health check available at http://localhost:${PORT}/health`);
	console.log(`👑 Super Admin Dashboard: http://admin.localhost:${PORT}`);
	console.log(`🏢 Tenant Dashboard: http://dashboard.localhost:${PORT}`);
});

export default app; 