const request = require('supertest');
const { createApp } = require('../../src/app');
const { RestauranteRepositorio } = require('../../src/repositories/RestauranteRepositorio');
const { InMemoryNotificaciones } = require('../../src/services/InMemoryNotificaciones');
const { EstadoAprobacion } = require('../../src/domain/estados');

describe('HU-01 · POST /restaurants (Pruebas HTTP)', () => {
    function buildApp(restaurantesIniciales = []){
        const restaurantes = new RestauranteRepositorio(restaurantesIniciales);
        
        const notificaciones = new InMemoryNotificaciones();

        const app = createApp({ restaurantes, notificaciones });
        
        return { app, restaurantes, notificaciones };
    }

    test('HU-01 CA1 · Devuelve 201 al solicitar el alta correctamente', async () => {
        const { app, restaurantes, notificaciones } = buildApp();

        const res = await request(app)
            .post('/restaurants')
            .send({ 
                id_restaurante: 'RES-01',
                id_usuario: 'USR-01',
                nombre: 'El Puchero de la Abuela',
                cif: 'A12345678' 
            });

        expect(res.status).toBe(201);

        expect(res.body.estado_aprobacion).toBe(EstadoAprobacion.PENDIENTE);

        expect(restaurantes.findById('RES-01')).not.toBeNull();

        expect(notificaciones.enviadas).toHaveLength(1);
    });

    test('HU-01 CA2 · Devuelve 409 cuando el propietario ya tiene un restaurante', async () => {
        const { app,restaurantes,notificaciones } = buildApp([{
            id_restaurante: 'RES-01',
            id_usuario: 'USR-01',
            nombre: 'El Puchero de la Abuela',
            cif: 'A12345678',
            estado_aprobacion: EstadoAprobacion.APROBADO
        }]);

        const res = await request(app)
            .post('/restaurants')
            .send({ 
                id_restaurante: 'RES-02',
                id_usuario: 'USR-01',
                nombre: 'El Pucherito de la Abuela',
                cif: 'B12345678'
            });

        expect(res.status).toBe(409);

        expect(res.body.reason).toBe('Solo se permite un local por restaurante');

        expect(restaurantes.findAll()).toHaveLength(1);

        expect(notificaciones.enviadas).toHaveLength(0);
    });

    test('HU-01 RN-01 · Devuelve 201 para propietarios diferentes', async () => {
        const { app, restaurantes } = buildApp([{
            id_restaurante: 'RES-01',
            id_usuario: 'USR-01',
            nombre: 'El Puchero de la Abuela',
            cif: 'A12345678'
        }]);

        const res = await request(app)
            .post('/restaurants')
            .send({
                id_restaurante: 'RES-02',
                id_usuario: 'USR-02',
                nombre: 'Casa Pepe',
                cif: 'B12345678'
            });

        expect(res.status).toBe(201);

        expect(restaurantes.findAll()).toHaveLength(2)
    });

    test('HU-01 RN-01 · Devuelve 409 si ya existe una solicitud pendiente', async () => {
        const { app, restaurantes } = buildApp([{
            id_restaurante: 'RES-01',
            id_usuario: 'USR-01',
            nombre: 'El Puchero de la Abuela',
            cif: 'A12345678',
            estado_aprobacion: EstadoAprobacion.PENDIENTE
        }]);

        const res = await request(app)
            .post('/restaurants')
            .send({
                id_restaurante: 'RES-02',
                id_usuario: 'USR-01',
                nombre: 'El Pucherito de la Abuela',
                cif: 'B12345678'
            });

        expect(res.status).toBe(409);

        expect(res.body.reason).toBe('Solo se permite un local por restaurante');
    
        expect(restaurantes.findAll()).toHaveLength(1);
    });

    test.each([
    ['id_usuario', 'Se debe de introducir el ID del propietario.'],
    ['nombre', 'Se debe de introducir el nombre del restaurante.'],
    ['cif','Se debe de introducir el CIF del restaurante.']
  ])('HU-01 · Devuelve 400 si falta %s', async (campo, motivo) => {

    const { app, restaurantes, notificaciones } = buildApp();

    const datos = {
      id_restaurante: 'RES-01',
      id_usuario: 'USR-01',
      nombre: 'El Puchero de la Abuela',
      cif: 'A12345678'
    };

    delete datos[campo];

    const res = await request(app)
      .post('/restaurants')
      .send(datos);

    expect(res.status).toBe(400);

    expect(res.body.reason).toBe(motivo);
    
    expect(restaurantes.findAll()).toHaveLength(0);

    expect(notificaciones.enviadas).toHaveLength(0);
  });
});
