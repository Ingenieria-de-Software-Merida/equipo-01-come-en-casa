const { Restaurante } = require('../domain/Restaurante');
const { EstadoAprobacion } = require('../domain/estados');
const { BusinessRuleError } = require('../domain/BusinessRuleError');

class AltaRestauranteServicio {
    
    constructor({ restaurantes, notificaciones }){
        this.restaurantes = restaurantes;
        this.notificaciones = notificaciones;
    }

    solicitarAlta(datosRestaurante) {
        const existente = this.restaurantes.findAll((r) => r.id_usuario === datosRestaurante.id_usuario);

        if(existente.length > 0){
            throw new BusinessRuleError(409,'Solo se permite un local por restaurante');
        }

        const restaurante = new Restaurante({
            ...datosRestaurante, estado_aprobacion: EstadoAprobacion.PENDIENTE
        });

        this.restaurantes.save(restaurante);

        this.notificaciones.notificar(
            'ADMIN-01',
            'SOLICITUD_ALTA',
            'Nueva solicitud de alta de restaurante'
        );

        return restaurante;
    }
}

module.exports = { AltaRestauranteServicio };