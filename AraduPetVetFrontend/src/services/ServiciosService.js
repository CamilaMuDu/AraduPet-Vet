
import axios from 'axios';

const BASE_URL = import.meta.env.VITE_BASE_URL + 'servicio';

class ServiciosService {

    getServicios() {
        return axios.get(BASE_URL);
    }

    getServicioById(id) {
        return axios.get(BASE_URL + '/get/' + id);
    }

    createServicio(servicio) {
        return axios.post(BASE_URL + '/create', servicio);
    }

    updateServicio(id, servicio) {
        return axios.post(BASE_URL + '/update/' + id, servicio);
    }

    deleteServicio(id) {
        return axios.delete(BASE_URL + '/delete/' + id);
    }
}

export default new ServiciosService();