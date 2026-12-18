const request = require('supertest');
const { createApp } = require('../../src/app');
const { RepartidorRepositorio } = require('../../src/repositories/RepartidorRepositorio');

describe('HU-11 · Disponibilidad del repartidor HTTP', () => {
    let app;
    let repartidores;

    beforeEach(() => {
        repartidores = new RepartidorRepositorio();

        repartidores.save({
            id_repartidor: 'REP-01',
            nombre: 'Repartidor de prueba',
            disponible: true
        });

        app = createApp({ repartidores });
    });

    test('CA1 · desconectar repartidor devuelve 200', async () => {
        const response = await request(app)
            .patch('/drivers/REP-01/availability')
            .send({ disponible: false });

        expect(response.status).toBe(200);
        expect(response.body.disponible).toBe(false);
        expect(repartidores.findDisponibles()).toHaveLength(0);
    });

    test('RF-15 · permite volver a conectarse', async () => {
        repartidores.findById('REP-01').disponible = false;

        const response = await request(app)
            .patch('/drivers/REP-01/availability')
            .send({ disponible: true });

        expect(response.status).toBe(200);
        expect(response.body.disponible).toBe(true);
        expect(repartidores.findDisponibles()).toHaveLength(1);
    });

    test('Repartidor inexistente devuelve 404', async () => {
        const response = await request(app)
            .patch('/drivers/INEXISTENTE/availability')
            .send({ disponible: false });

        expect(response.status).toBe(404);
        expect(response.body.reason).toBe('Repartidor no encontrado');
    });

    test.each(['false', 1, null, undefined])(
        'Disponibilidad incorrecta (%s) devuelve 400',
        async (valor) => {
            const response = await request(app)
                .patch('/drivers/REP-01/availability')
                .send({ disponible: valor });

            expect(response.status).toBe(400);
            expect(repartidores.findById('REP-01').disponible).toBe(true);
        }
    );
});