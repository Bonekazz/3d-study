const FPS = 60;

const canvas = document.getElementById("canvas") as HTMLCanvasElement;
if (!canvas) throw new Error("");

const ctx = (canvas as HTMLCanvasElement)!.getContext("2d");
if (!ctx) throw new Error("");

canvas.width = 800;
canvas.height = 800;

const screenWidth = canvas.width;
const screenHeight = canvas.height;

ctx.fillStyle = "#000000";
ctx.fillRect(0,0, screenWidth, screenHeight);

interface Camera { 
    x: number,
    y: number,
    z: number,
    yaw: number,        // rotation on Y
    pitch: number,      // rotation on X
    roll: number,       // rotation on Z
}

// this function translate the world position based on the camera
// as the commom way to move and rotate the camera is by moving and rotating the world instead.
function worldToCameraSpace(point: Point3D, cam: Camera) {
    // 1. Translação Inversa: Traz o mundo para a origem da câmera
    let x = point.x - cam.x;
    let y = point.y - cam.y;
    let z = point.z - cam.z;

    // 2. Rotação Inversa no eixo Y (Yaw / Esquerda-Direita)
    const cosYaw = Math.cos(-cam.yaw);
    const sinYaw = Math.sin(-cam.yaw);
    
    let xRotated = x * cosYaw - z * sinYaw;
    let zRotated = x * sinYaw + z * cosYaw;

    // 3. Rotação Inversa no eixo X (Pitch / Cima-Baixo)
    const cosPitch = Math.cos(-cam.pitch);
    const sinPitch = Math.sin(-cam.pitch);
    
    let yRotated = y * cosPitch - zRotated * sinPitch;
    let zFinal   = y * sinPitch + zRotated * cosPitch;

    return {
        x: xRotated,
        y: yRotated,
        z: zFinal
    };
}

const camera: Camera = { 
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    pitch: 0,
    roll: 0
}

const camSpeed = 0.2;
const camRotSpeed = 0.05;

window.addEventListener('keydown', (e) => {

    if (e.key === 'w' || e.key === 'W') {
        camera.x += Math.sin(camera.yaw) * camSpeed;
        camera.z += Math.cos(camera.yaw) * camSpeed;
    }
    if (e.key === 's' || e.key === 'S') {
        camera.x -= Math.sin(camera.yaw) * camSpeed;
        camera.z -= Math.cos(camera.yaw) * camSpeed;
    }

    if (e.key === 'a' || e.key === 'A') {
        // Anda de lado (Strafe esquerda)
        camera.x -= Math.cos(camera.yaw) * camSpeed;
        camera.z += Math.sin(camera.yaw) * camSpeed;
    }
    if (e.key === 'd' || e.key === 'D') {
        // Anda de lado (Strafe direita)
        camera.x += Math.cos(camera.yaw) * camSpeed;
        camera.z -= Math.sin(camera.yaw) * camSpeed;
    }

});

const mouseSensitivity = 0.002;

canvas.addEventListener('click', () => {
    canvas.requestPointerLock();
});


document.addEventListener('mousemove', (e) => {
    // Verifica se o canvas realmente está com o foco do mouse travado
    if (document.pointerLockElement === canvas) {
        
        // Rotação Horizontal (Eixo Y): Movimento horizontal do mouse muda o Yaw
        camera.yaw -= e.movementX * mouseSensitivity;

        // Rotação Vertical (Eixo X): Movimento vertical do mouse muda o Pitch
        // Usamos o sinal de menos (-) porque mover o mouse para baixo (Y positivo) deve olhar para baixo
        camera.pitch += e.movementY * mouseSensitivity;

        // Trava de segurança para o Pitch (Não deixa a câmera dar uma cambalhota)
        const maxPitch = Math.PI / 2 - 0.05; // Quase 90 graus
        if (camera.pitch > maxPitch)  camera.pitch = maxPitch;
        if (camera.pitch < -maxPitch) camera.pitch = -maxPitch;
    }
});


interface Point2D { x: number, y: number };
interface Point3D { x: number, y: number, z: number };

function screen({x,y}: Point2D) {
    return {
        x: (x + 1) / 2 * screenWidth,
        y: (1 - (y + 1) / 2) * screenHeight,
    }
}

function point({ x, y }: Point2D) {
    const size = 8;
    ctx!.fillStyle = "white";
    ctx!.fillRect(x - size/2, y - size/2, size, size);
}

function project3D({ x, y, z }: Point3D): Point2D {
    return {
        x: x / z,
        y: y / z
    }
}

function rotate_xz({ x, y, z}: Point3D, angle: number): Point3D {
    // formula
    // x' = x cos θ − y sin θ
    // y' = x sin θ + y cos θ

    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    return {
        x: x * cos - z * sin,
        y,
        z: x * sin + z * cos
    }
}

function translate_z({ x, y, z }: Point3D, dz: number): Point3D {
    return { x, y, z: z + dz};
}

function clear() {
    ctx!.fillStyle = "#000000";
    ctx!.fillRect(0,0, screenWidth, screenHeight);
}

const cube = { 
    pos: { x: 0, y: 0.5, z: 8 },
    angle: 0,
    vs: [
        {x:  0.25, y:  0.25, z:  0.25},
        {x: -0.25, y:  0.25, z:  0.25},
        {x:  0.25, y: -0.25, z:  0.25},
        {x: -0.25, y: -0.25, z:  0.25},

        {x:  0.25, y:  0.25, z: -0.25},
        {x: -0.25, y:  0.25, z: -0.25},
        {x:  0.25, y: -0.25, z: -0.25},
        {x: -0.25, y: -0.25, z: -0.25},
    ]
}

let angle = 0.3;

function frame() {
    const deltaTime = 1/FPS;
    angle += 1 * Math.PI * deltaTime;
    clear();

    cube.angle += 1 * Math.PI * deltaTime;

    for (const v of cube.vs) {
        const localRotated = rotate_xz(v, cube.angle);

        const worldPos = {
            x: localRotated.x + cube.pos.x,
            y: localRotated.y + cube.pos.y,
            z: localRotated.z + cube.pos.z
        };

        const cameraPos = worldToCameraSpace(worldPos, camera);

        if (cameraPos.z <= 0.1 ) continue;
        point(
            screen(
                project3D(
                    cameraPos
                )
            )
        );
    }
    
    setTimeout(frame, 1000/FPS);

 }
setTimeout(frame, 1000/FPS)