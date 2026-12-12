const request = require('supertest');
const { createApp } = require('../../src/app');
const { BusinessRuleError } = require('../../src/domain/BusinessRuleError');
const { InMemoryRepository } = require('../../src/repositories/InMemoryRepository');

describe('Común · Esqueleto del backend (createApp)', () => {
    test('Común · inicializa por defecto los repositorios de Come en Casa y el reloj', () => {
        const app = createApp();
        const deps = app.locals.dependencies;

        expect(deps).toBeDefined();
        expect(deps.clientes).toBeInstanceOf(InMemoryRepository);
        expect(deps.restaurantes).toBeInstanceOf(InMemoryRepository);
        expect(deps.platos).toBeInstanceOf(InMemoryRepository);
        expect(deps.promociones).toBeInstanceOf(InMemoryRepository);
        expect(deps.repartidores).toBeInstanceOf(InMemoryRepository);
        expect(deps.pedidos).toBeInstanceOf(InMemoryRepository);
        expect(deps.repartos).toBeInstanceOf(InMemoryRepository);
        expect(deps.valoraciones).toBeInstanceOf(InMemoryRepository);
        expect(typeof deps.clock).toBe('function');
    });

    test('Común · convierte BusinessRuleError en respuesta HTTP con su código y reason', async () => {
        const app = createApp({
            registerRoutes: (router) => {
                router.get('/test-business-error', () => {
                    throw new BusinessRuleError(409, 'Conflicto de regla de negocio');
                });
            },
        });

        const res = await request(app).get('/test-business-error');

        expect(res.status).toBe(409);
        expect(res.body).toEqual({ reason: 'Conflicto de regla de negocio' });
    });

    test('Común · devuelve 404 con reason en rutas inexistentes y 400 ante JSON inválido', async () => {
        const app = createApp();

        const notFound = await request(app).get('/ruta-que-no-existe');
        expect(notFound.status).toBe(404);
        expect(notFound.body).toEqual({ reason: 'No existe GET /ruta-que-no-existe' });

        const badJson = await request(app)
            .post('/ruta-que-no-existe')
            .set('Content-Type', 'application/json')
            .send('{ json-roto');
        expect(badJson.status).toBe(400);
        expect(badJson.body).toEqual({ reason: 'El cuerpo de la petición no es JSON válido' });
    });
});