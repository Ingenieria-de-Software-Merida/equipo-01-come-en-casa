const request = require('supertest');
const { createApp } = require('../../src/app');
const { RestauranteRepositorio } = require('../../src/repositories/RestauranteRepositorio');
const { fixedClock } = require('../../src/clock');

describe('HU-04 · POST /restaurants/:id/pause (Pruebas HTTP)', () => {
    function buildApp(horaIso = '2026-12-12T20:00:00.000Z')
    {
        const clock = fixedClock(horaIso);
        const restaurantes = new RestauranteRepositorio([
            {
                id_restaurante: 'RES-01',
                nombre: 'Casa Pepe',
            },
        ]);
        const app = createApp({ restaurantes, clock });
        return { app, restaurantes, clock };
    }

    test('200 OK · Activa pausa de hasta 60 min y devuelve pausaHasta', async () => {
        const { app } = buildApp();

        const res = await request(app)
            .post('/restaurants/RES-01/pause')
            .send({ duracionMinutos: 60 });

        expect(res.status).toBe(200);
        expect(res.body.pausaHasta).toBe('2026-12-12T21:00:00.000Z');
    });

    test('400 Bad Request · Rechaza pausa superior a 60 min o indefinida', async () => {
        const { app } = buildApp();

        const res = await request(app)
            .post('/restaurants/RES-01/pause')
            .send({ duracionMinutos: 61 });

        expect(res.status).toBe(400);
        expect(res.body.reason).toBe('El límite máximo de pausa es de 60 minutos');
    });

    test('409 Conflict · Rechaza modificar una pausa ya activa', async () => {
        const { app } = buildApp();

        await request(app).post('/restaurants/RES-01/pause').send({ duracionMinutos: 30 });
        const res = await request(app).post('/restaurants/RES-01/pause').send({ duracionMinutos: 10 });

        expect(res.status).toBe(409);
        expect(res.body.reason).toBe('La pausa no puede modificarse ni cancelarse una vez iniciada');
    });

    test('404 Not Found · Devuelve 404 si el restaurante no existe', async () => {
        const { app } = buildApp();

        const res = await request(app)
            .post('/restaurants/RES-999/pause')
            .send({ duracionMinutos: 15 });

        expect(res.status).toBe(404);
        expect(res.body.reason).toBe('Restaurante no encontrado');
    });
});
