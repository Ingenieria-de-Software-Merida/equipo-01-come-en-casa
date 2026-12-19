const { RestauranteRepositorio } = require('../../src/repositories/RestauranteRepositorio');
const { InMemoryNotificaciones } = require('../../src/services/InMemoryNotificaciones');
const { EstadoAprobacion } = require('../../src/domain/estados');
const { AltaRestauranteServicio } = require('../../src/services/AltaRestauranteServicio');

describe('HU-01 · Solicitar alta de restaurante (Pruebas unitarias)', () => {
  function buildServicio(restaurantesIniciales = []){
    const restaurantes = new RestauranteRepositorio(restaurantesIniciales);
    const notificaciones = new InMemoryNotificaciones();

    const servicio = new AltaRestauranteServicio ({ restaurantes, notificaciones });

    return { servicio, restaurantes, notificaciones };
  } 

  test('HU-01 CA1 · Permite solicitar el alta sin tener otro local registrado', () => {
    const { servicio, restaurantes, notificaciones } = buildServicio();
    const solicitud = servicio.solicitarAlta({
      id_restaurante: 'RES-01',
      id_usuario: 'USR-01',
      nombre: 'El Puchero de la Abuela',
      cif: 'A12345678'
    });

    expect(solicitud.estado_aprobacion).toBe(EstadoAprobacion.PENDIENTE);

    expect(restaurantes.findById('RES-01')).not.toBeNull();

    expect(notificaciones.enviadas).toHaveLength(1);
  });

  test('HU-01 CA2 · Rechaza solicitar un segundo local del mismo propietario', () => {
    const { servicio, restaurantes, notificaciones } = buildServicio([{
      id_restaurante: 'RES-01',
      id_usuario: 'USR-01',
      nombre: 'El Puchero de la Abuela',
      cif: 'A12345678',
      estado_aprobacion: EstadoAprobacion.APROBADO
      }
    ]);

    expect(() => servicio.solicitarAlta({
      id_restaurante: 'RES-02',
      id_usuario: 'USR-01',
      nombre: 'El Pucherito de la Abuela ',
      cif: 'B12345678',
      })).toThrow('Solo se permite un local por restaurante');
  
    expect(restaurantes.findAll()).toHaveLength(1);

    expect(notificaciones.enviadas).toHaveLength(0);
  });

  test('HU-01 (RN-01) · Permite registrar locales de propietarios diferentes', () => {
    const { servicio, restaurantes } = buildServicio([{
      id_restaurante: 'RES-01',
      id_usuario: 'USR-01',
      nombre: 'El Puchero de la Abuela',
      cif: 'A12345678',
      estado_aprobacion: EstadoAprobacion.APROBADO
      }
    ]);

    const solicitud = servicio.solicitarAlta({
      id_restaurante: 'RES-02',
      id_usuario: 'USR-02',
      nombre: 'Casa Pepe',
      cif: 'B12345678',
    });
    
    expect(solicitud.estado_aprobacion).toBe(EstadoAprobacion.PENDIENTE);

    expect(restaurantes.findAll()).toHaveLength(2);
  });

  test('HU-01 (RN-01) · Rechaza una segunda solicitud mientras existe otra pendiente', () => {
    const { servicio, restaurantes } = buildServicio([{
      id_restaurante: 'RES-01',
      id_usuario: 'USR-01',
      nombre: 'El Puchero de la Abuela',
      cif: 'A12345678',
      estado_aprobacion: EstadoAprobacion.PENDIENTE
      }
    ]);

    expect(() => servicio.solicitarAlta({
      id_restaurante: 'RES-02',
      id_usuario: 'USR-01',
      nombre: 'El pucherito de la Abuela',
      cif: 'B12345678',
    })).toThrow('Solo se permite un local por restaurante');
    
    expect(restaurantes.findAll()).toHaveLength(1);
  });

  test.each([
    ['id_usuario', 'Se debe de introducir el ID del propietario.'],
    ['nombre', 'Se debe de introducir el nombre del restaurante.'],
    ['cif','Se debe de introducir el CIF del restaurante.']
  ])('HU-01 · Rechaza solicitudes sin %s', (campo, motivo) => {

    const { servicio, restaurantes, notificaciones } = buildServicio();

    const datos = {
      id_restaurante: 'RES-01',
      id_usuario: 'USR-01',
      nombre: 'El Puchero de la Abuela',
      cif: 'A12345678'
    };

    delete datos[campo];

    expect(() => servicio.solicitarAlta(datos)).toThrow(motivo);

    expect(restaurantes.findAll()).toHaveLength(0);

    expect(notificaciones.enviadas).toHaveLength(0);
  });
});
