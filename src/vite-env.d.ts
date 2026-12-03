/// <reference types="vite/client" />

interface ImportMetaEnv {
	/** grundstock-backend's base URL, set per Vite mode in .env.<mode> */
	readonly VITE_API_URL: string;
}
