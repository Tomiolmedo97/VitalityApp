# ✦ Vitality

Aplicación de control de hidratación y nutrición.

## Características

- 💧 **Control de hidratación** - Seguimiento diario de consumo de agua
- 🍎 **Control nutricional** - Registro de calorías y macronutrientes
- 📏 **Registro corporal** - Seguimiento de peso e IMC
- 🔥 **Calculadora TDEE** - Calcula tus calorías ideales
- ⭐ **Favoritos y comidas guardadas** - Acceso rápido a tus alimentos frecuentes
- 📊 **Historial** - Visualiza tu progreso
- 🌙 **Modo oscuro** - Interfaz adaptable
- 📱 **100% Responsive** - Funciona en cualquier dispositivo

## Instalación local

```bash
# Clonar el repositorio
git clone https://github.com/TU-USUARIO/vitality-app.git

# Entrar al directorio
cd vitality-app

# Instalar dependencias
npm install

# Ejecutar en desarrollo
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000) en tu navegador.

## Desplegar en Vercel

### Opción 1: Desde GitHub (Recomendado)

1. **Subí el código a GitHub:**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/vitality-app.git
   git push -u origin main
   ```

2. **Conectá con Vercel:**
   - Andá a [vercel.com](https://vercel.com)
   - Hacé click en "Add New Project"
   - Importá tu repositorio de GitHub
   - Click en "Deploy"

### Opción 2: Vercel CLI

```bash
# Instalar Vercel CLI
npm i -g vercel

# Desplegar
vercel
```

## Almacenamiento de datos

Los datos se guardan en el **localStorage** del navegador de cada usuario:
- ✅ Los datos persisten entre sesiones
- ✅ Cada persona tiene sus propios datos privados
- ⚠️ Si el usuario borra los datos del navegador, pierde la información
- ⚠️ Los datos no se sincronizan entre dispositivos

## Tecnologías

- [Next.js 14](https://nextjs.org/)
- [React 18](https://reactjs.org/)
- CSS-in-JS (estilos inline)

## Licencia

MIT
