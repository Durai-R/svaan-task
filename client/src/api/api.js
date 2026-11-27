import axios from "axios";

export const baseUrl = import.meta.env.VITE_API_URL;

const api = axios.create({
  baseURL: `${baseUrl}/api`
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  console.log(token)
  if (token) {
    config.headers.Authorization = `Baerer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
    (response)=> response,
    (error)=>{
        if( error.response?.status === 401 && localStorage.getItem("token")){
            // localStorage.removeItem("token");
            // localStorage.removeItem("user");
            // window.location.href = "/login"
        }

        return Promise.reject(error);
    }
)


export default api;