/*************************
  CONFIG
**************************/
let pieceCounter = 1
let isValidated = false
let validatedOrder = []


// ====== TYPES DE LIAISONS ======
const LINK_TYPE_MAP = {
  // A
  "111110":"A","111101":"A","111011":"A","110111":"A","101111":"A","011111":"A",

  // B
  "111100":"B","111001":"B","110011":"B","100111":"B","001111":"B","011110":"B",

  // C
  "111000":"C","110001":"C","100011":"C","000111":"C","001110":"C","011100":"C",

  // D
  "110000":"D","100001":"D","000011":"D","000110":"D","001100":"D","011000":"D",

  // E
  "100000":"E","000001":"E","000010":"E","000100":"E","001000":"E","010000":"E",

  // F
  "011101":"F","111010":"F","110101":"F","101011":"F","010111":"F","101110":"F",

  // G
  "011011":"G","110110":"G","101101":"G",

  // H
  "001101":"H","011010":"H","110100":"H","101001":"H","100110":"H","010011":"H",

  // I
  "011001":"I","110010":"I","100101":"I","001011":"I","010110":"I","101100":"I",

  // J
  "010010":"J","100100":"J","001001":"J",

  // K
  "101000":"K","010001":"K","100010":"K","000101":"K","001010":"K","010100":"K",

  // L
  "111111":"L",
  
  //M
  "101010":"M","010101":"M"
}

// ====== DIRECTIONS HEX ======
const HEX_DIRS = [
  {q:1, r:0},
  {q:1, r:-1},
  {q:0, r:-1},
  {q:-1, r:0},
  {q:-1, r:1},
  {q:0, r:1}
]

const HEX_RADIUS = 30
const GRID_SIZE = 8

let selectedThickness = 1
const grid = new Map()

function getConnections(h){
  let bits = []

  for(let i=0;i<6;i++){
    const d = HEX_DIRS[i]
    const key = `${h.q + d.q},${h.r + d.r}`
    bits.push(grid.has(key) ? "1" : "0")
  }

  return bits.join("")
}


// hauteurs réelles (cm)
const HEIGHTS = {
  1: 0.875,
  2: 1.75,
  3: 2.624,
  4: 3.5   // lumière
}
const HEIGHT_SCALE = 0.15

/*************************
  CANVAS 2D HEX GRID
**************************/
const canvas = document.getElementById("grid")
const ctx = canvas.getContext("2d")

canvas.width = 800
canvas.height = 600

function drawHex(x,y,size){
  ctx.beginPath()
  for(let i=0;i<6;i++){
    let angle = Math.PI/3*i + Math.PI/6
    let px = x + size*Math.cos(angle)
    let py = y + size*Math.sin(angle)
    if(i===0) ctx.moveTo(px,py)
    else ctx.lineTo(px,py)
  }
  ctx.closePath()
  ctx.strokeStyle = "#444"
  ctx.stroke()
}

function axialToPixel(q,r){
  const x = HEX_RADIUS * Math.sqrt(3)*(q + r/2)
  const y = HEX_RADIUS * 3/2 * r
  return {x,y}
}

function drawGrid(){
  ctx.clearRect(0,0,canvas.width,canvas.height)

  for(let q=-GRID_SIZE;q<=GRID_SIZE;q++){
    for(let r=-GRID_SIZE;r<=GRID_SIZE;r++){

      const pos = axialToPixel(q,r)
      const cx = pos.x + canvas.width/2
      const cy = pos.y + canvas.height/2

      // hex
      ctx.beginPath()
      for(let i=0;i<6;i++){
        let angle = Math.PI/3*i + Math.PI/6
        let px = cx + (HEX_RADIUS-1)*Math.cos(angle)
        let py = cy + (HEX_RADIUS-1)*Math.sin(angle)
        if(i===0) ctx.moveTo(px,py)
        else ctx.lineTo(px,py)
      }
      ctx.closePath()
      ctx.strokeStyle = "#444"
      ctx.stroke()

      const key = `${q},${r}`

      // ---- AFFICHAGE TEXTE ----
      if(grid.has(key)){
        const h = grid.get(key)

        ctx.fillStyle = "#fff"
        ctx.font = "bold 14px Arial"
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"

        if(!isValidated){
          // mode édition ? afficher épaisseur
          ctx.fillText(h.thickness, cx, cy)
        }else{
          // mode validation ? afficher ID pièce
          ctx.fillText(h.index, cx, cy)
        }
      }
    }
  }
}



function pixelToHex(x,y){
  x -= canvas.width/2
  y -= canvas.height/2
  const q = (Math.sqrt(3)/3*x - 1/3*y)/HEX_RADIUS
  const r = (2/3*y)/HEX_RADIUS
  return hexRound(q,r)
}

function hexRound(q,r){
  let x = q
  let z = r
  let y = -x-z
  let rx = Math.round(x)
  let ry = Math.round(y)
  let rz = Math.round(z)
  const x_diff = Math.abs(rx-x)
  const y_diff = Math.abs(ry-y)
  const z_diff = Math.abs(rz-z)
  if(x_diff>y_diff && x_diff>z_diff) rx = -ry-rz
  else if(y_diff>z_diff) ry = -rx-rz
  else rz = -rx-ry
  return {q:rx,r:rz}
}

canvas.addEventListener("click",(e)=>{
  const rect = canvas.getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  const h = pixelToHex(x,y)
  const key = `${h.q},${h.r}`

  if(grid.has(key)){
  grid.delete(key)
  }else{
  grid.set(key,{
    q:h.q,
    r:h.r,
    thickness:selectedThickness,
    index: pieceCounter++
  })
}

  drawGrid()
  update3D()
})

drawGrid()

/*************************
  UI
**************************/
document.querySelectorAll(".size").forEach(btn=>{
  btn.addEventListener("click",()=>{
    selectedThickness = parseInt(btn.dataset.size)

    document.querySelectorAll(".size").forEach(b=>b.classList.remove("active"))
    btn.classList.add("active")
  })
})

/*************************
  3D THREE.JS
**************************/
const container3D = document.getElementById("three-container")

const fullscreenBtn = document.getElementById("fullscreen-btn")
const wrapper = document.getElementById("three-wrapper")

fullscreenBtn.addEventListener("click", ()=>{
  if(!document.fullscreenElement){
    wrapper.requestFullscreen()
  }else{
    document.exitFullscreen()
  }
})

document.addEventListener("fullscreenchange", ()=>{
  resizeRenderer()
})

const scene = new THREE.Scene()
scene.background = new THREE.Color(0x111111)

const camera = new THREE.PerspectiveCamera(
  60,
  container3D.clientWidth/container3D.clientHeight,
  0.1,
  1000
)

camera.position.set(0,10,18)
camera.lookAt(0,0,0)

const renderer = new THREE.WebGLRenderer({antialias:true})
renderer.setSize(container3D.clientWidth, container3D.clientHeight)
container3D.appendChild(renderer.domElement)

// lumières
const light = new THREE.DirectionalLight(0xffffff,1.4)
light.position.set(10,20,10)
scene.add(light)

const ambient = new THREE.AmbientLight(0x404040)
scene.add(ambient)

// groupe hex
const hexGroup = new THREE.Group()
scene.add(hexGroup)

// axial -> 3D
function hexTo3D(q,r){
  const x = Math.sqrt(3)*q + Math.sqrt(3)/2*r
  const z = 3/2*r
  return {x,z}
}


function createHexMesh(thickness){

  function createHexShape(scale=1){
    const shape = new THREE.Shape()
    for(let i=0;i<6;i++){
      let angle = Math.PI/3*i + Math.PI/6
      let x = Math.cos(angle) * scale
      let y = Math.sin(angle) * scale
      if(i===0) shape.moveTo(x,y)
      else shape.lineTo(x,y)
    }
    shape.closePath()
    return shape
  }

  const height = HEIGHTS[thickness] * HEIGHT_SCALE
  const shape = createHexShape(1)

  const blackMat = new THREE.MeshStandardMaterial({
    color: 0x0a0a0a,
    metalness: 0.2,
    roughness: 0.4
  })

  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 0.6
  })

  const group = new THREE.Group()

  if(thickness === 4){
    // === structure noir / blanc / noir ===
    const blackBottom = height * 0.45   // ~2.3cm
    const whiteBand   = height * 0.30   // ~1cm
    const blackTop    = height * 0.25   // ~2mm visuel

    // bas noir
    const geoBottom = new THREE.ExtrudeGeometry(shape,{
      depth:blackBottom,
      bevelEnabled:false
    })
    const bottom = new THREE.Mesh(geoBottom, blackMat)
    bottom.rotation.x = -Math.PI/2
    bottom.position.y = 0
    group.add(bottom)

    // bande blanche
    const geoWhite = new THREE.ExtrudeGeometry(shape,{
      depth:whiteBand,
      bevelEnabled:false
    })
    const white = new THREE.Mesh(geoWhite, whiteMat)
    white.rotation.x = -Math.PI/2
    white.position.y = blackBottom
    group.add(white)

    // haut noir
    const geoTop = new THREE.ExtrudeGeometry(shape,{
      depth:blackTop,
      bevelEnabled:false
    })
    const top = new THREE.Mesh(geoTop, blackMat)
    top.rotation.x = -Math.PI/2
    top.position.y = blackBottom + whiteBand
    group.add(top)

  }else{
    // hexagones normaux
    const geo = new THREE.ExtrudeGeometry(shape,{
      depth: height,
      bevelEnabled:false
    })
    const mesh = new THREE.Mesh(geo, blackMat)
    mesh.rotation.x = -Math.PI/2
    group.add(mesh)
  }

  return group
}


// update 3D
function update3D(){
  while(hexGroup.children.length>0){
    hexGroup.remove(hexGroup.children[0])
  }

  for(let h of grid.values()){
    const pos = hexTo3D(h.q,h.r)
    const mesh = createHexMesh(h.thickness)
    mesh.position.set(pos.x,0,pos.z)
    hexGroup.add(mesh)
  }
}
/*************************
  CONTROLES SOURIS (ORBIT CAMERA PRO)
**************************/

let isRotating = false
let isPanning = false
let lastX = 0
let lastY = 0

let theta = Math.PI / 4   // rotation horizontale
let phi   = Math.PI / 3   // rotation verticale
let radius = 22

let target = new THREE.Vector3(0, 0, 0)

renderer.domElement.addEventListener("contextmenu", e => e.preventDefault())

renderer.domElement.addEventListener("mousedown", (e)=>{
  lastX = e.clientX
  lastY = e.clientY

  if(e.button === 0) isRotating = true   // clic gauche
  if(e.button === 2) isPanning  = true   // clic droit
})

window.addEventListener("mouseup", ()=>{
  isRotating = false
  isPanning = false
})

window.addEventListener("mousemove", (e)=>{
  const dx = e.clientX - lastX
  const dy = e.clientY - lastY
  lastX = e.clientX
  lastY = e.clientY

  // rotation
  if(isRotating){
    theta -= dx * 0.005
    phi   -= dy * 0.005

    // limites verticales (évite flip caméra)
    const eps = 0.05
    phi = Math.max(eps, Math.min(Math.PI - eps, phi))
  }

  // déplacement (pan)
  if(isPanning){
    const panSpeed = 0.02

    const right = new THREE.Vector3(
      Math.cos(theta), 0, -Math.sin(theta)
    )

    const forward = new THREE.Vector3(
      Math.sin(theta), 0, Math.cos(theta)
    )

    target.addScaledVector(right, -dx * panSpeed)
    target.addScaledVector(forward, dy * panSpeed)
  }
})

window.addEventListener("wheel",(e)=>{
  radius += e.deltaY * 0.01
  radius = Math.max(6, Math.min(80, radius))
})

function animate(){
  requestAnimationFrame(animate)

  // conversion sphérique ? cartésien
  const x = radius * Math.sin(phi) * Math.sin(theta)
  const y = radius * Math.cos(phi)
  const z = radius * Math.sin(phi) * Math.cos(theta)

  camera.position.set(
    target.x + x,
    target.y + y,
    target.z + z
  )

  camera.lookAt(target)
  renderer.render(scene,camera)
}
animate()
function resizeRenderer(){
  const w = container3D.clientWidth
  const h = container3D.clientHeight

  camera.aspect = w / h
  camera.updateProjectionMatrix()
  renderer.setSize(w, h)
}
window.addEventListener("resize", resizeRenderer)

function analyzeHex(h){
  const pattern = getConnections(h)

  if(pattern === "000000"){
    throw new Error("Hexagone isole - configuration invalide")
  }

  const type = LINK_TYPE_MAP[pattern]

  if(!type){
    throw new Error("Pattern non reconnu : " + pattern)
  }

  h.pattern = pattern
  h.type = type
  h.partName = `${h.thickness}-${type}`
}
function numberHexes(){
  let i = 1
  for(let h of grid.values()){
    h.index = i++
  }
}



function drawHexOnContext(ctx,x,y,size){
  ctx.beginPath()
  for(let i=0;i<6;i++){
    const a = Math.PI/3*i + Math.PI/6
    const px = x + size*Math.cos(a)
    const py = y + size*Math.sin(a)
    if(i===0) ctx.moveTo(px,py)
    else ctx.lineTo(px,py)
  }
  ctx.closePath()
  ctx.fillStyle = "#222"
  ctx.fill()
  ctx.strokeStyle = "#555"
  ctx.lineWidth = 2
  ctx.stroke()
}
function generateNumberedImage(){
  const imgCanvas = document.createElement("canvas")
  imgCanvas.width = canvas.width
  imgCanvas.height = canvas.height
  const ctx2 = imgCanvas.getContext("2d")

  // fond
  ctx2.fillStyle = "#000"
  ctx2.fillRect(0,0,imgCanvas.width,imgCanvas.height)

  // hexagones sélectionnés uniquement
  for(let h of grid.values()){
    const pos = axialToPixel(h.q,h.r)
    const cx = pos.x + imgCanvas.width/2
    const cy = pos.y + imgCanvas.height/2

    // hex
    ctx2.beginPath()
    for(let i=0;i<6;i++){
      const a = Math.PI/3*i + Math.PI/6
      const px = cx + (HEX_RADIUS-1)*Math.cos(a)
      const py = cy + (HEX_RADIUS-1)*Math.sin(a)
      if(i===0) ctx2.moveTo(px,py)
      else ctx2.lineTo(px,py)
    }
    ctx2.closePath()
    ctx2.fillStyle = "#333"
    ctx2.fill()
    ctx2.strokeStyle = "#777"
    ctx2.lineWidth = 2
    ctx2.stroke()

    // numéro
    ctx2.fillStyle = "red"
    ctx2.font = "bold 28px Arial"
    ctx2.textAlign = "center"
    ctx2.textBaseline = "middle"
    ctx2.fillText(h.index,cx,cy)
  }

  return imgCanvas.toDataURL("image/png")
}
function generateNoticeText(){

  // ===== COMPTAGE DES PIECES =====
  const partCount = {}
    // ===== COMPTAGE DES LIAISONS =====
  let totalConnections = 0
  let liaison123 = 0
  let liaison4 = 0

  for(let h of grid.values()){
    const pattern = getConnections(h)
    const connections = pattern.split("1").length - 1
    totalConnections += connections
  }

  const realConnections = totalConnections / 2

  for(let h of grid.values()){
    const neighbors = getConnections(h)
    for(let i=0;i<6;i++){
      if(neighbors[i] === "1"){
        const d = HEX_DIRS[i]
        const key = `${h.q + d.q},${h.r + d.r}`
        if(grid.has(key)){
          const other = grid.get(key)

          if(h.index < other.index){
            if(h.thickness === 4 || other.thickness === 4){
              liaison4++
            }else{
              liaison123++
            }
          }
        }
      }
    }
  }

  for(let h of grid.values()){
    const name = `${h.thickness}-${h.type}.stl`
    if(!partCount[name]){
      partCount[name] = 0
    }
    partCount[name]++
  }

  let text = ""

  

  // ===== LISTE DES PIECES =====
  text += ">>> PIÈCES À IMPRIMER : \n"
  text += "=========================================================================\n"

  Object.keys(partCount).sort().forEach(name=>{
    text += `${name}   x${partCount[name]}`
	text += "\n"
  })
  text += "\n"
  text += "LIAISONS :\n"
  text += "---------------------------------------------\n"
  text += `relier 2mm à 2mm  x${liaison123 * 2}\n`
  text += `relier 1mm à 2mm  x${liaison4 * 2}\n`
  text += "\n"
  text += "\n"
  text += "=========================================================================\n\n"

  // ===== INSTRUCTIONS =====
  text += "                                              * INSTRUCTIONS D'ASSEMBLAGE *\n"
  text += "_____________________________________________________________________________\n\n"

  const sorted = [...grid.values()].sort((a,b)=>a.index-b.index)

  for(let h of sorted){
    text += `Étape ${h.index}\n`
    text += `Fichier STL :  ${h.thickness}-${h.type}.stl\n`
    text += `Placement numéro ${h.index}\n`
    text += "------------------------------\n"
  }

  text += "_____________________________________________________________________________\n\n"
  // ===== INFOS IMPRESSION =====
  text += "\nIMPRESSION 3D :\n"
  text += "Les fichiers 3D sont disponibles sur MakerWorld ou Creality Cloud\n"
  text += "- Écriture des fichiers : [épaisseur]-[type].stl\n"
  text += "-> Exemple : 4-H.stl\n"
  text += "- Télécharger uniquement les fichiers listés ci-dessus\n"
  text += "- Imprimer le nombre exact de pièces indiquées\n\n"

  // ===== ASSEMBLAGE =====
  text += "ASSEMBLAGE :\n"
  text += "- Suivre le plan numéroté\n"
  text += "- Respecter l'ordre des étapes\n"
  text += "- Relier les pièces par leurs liaisons prévues avec le fichier [relier]\n\n"

  text += "--------------------------------------------------------------------------------------------------------------------------------\n"
  text += "                                                              <<< PROJET >>>\n"
  text += "Système modulaire HexaLamp\n"
  text += "Conception & développement : Tim_Bricolage\n"
  text += "N'oubliez pas de laisser un petit commentaire et de partager vos réalisations\n"
  text += "Dites-moi aussi ce que je pourrais améliorer sur ce site\n\n"
  text += "VIDÉO D'ASSEMBLAGE DISPONIBLE SUR MA CHAINE YOUTUBE :"
  return text
}


function getNeighbors(q,r){
  return [
    [q+1,r], [q-1,r],
    [q,r+1], [q,r-1],
    [q+1,r-1], [q-1,r+1]
  ]
}

function getLiaisonCode(q,r){
  const dirs = getNeighbors(q,r)
  let bin = ""

  for(let d of dirs){
    const key = `${d[0]},${d[1]}`
    bin += grid.has(key) ? "1" : "0"
  }

  return bin
}

function getPieceName(thickness, bin){
  return `T${thickness}_${bin}`
}

async function generatePDF(imgData, noticeText){

  const { jsPDF } = window.jspdf
  const pdf = new jsPDF()

  // --- PAGE 1 : IMAGE ---
  pdf.setFontSize(16)
  pdf.text("NOTICE D'ASSEMBLAGE", 105, 15, {align:"center"})
  pdf.addImage(imgData, "PNG", 15, 25, 180, 130)

  // --- NOTICE MULTI-PAGES ---
  pdf.addPage()
  pdf.setFontSize(12)

  const pageHeight = pdf.internal.pageSize.height
  const marginTop = 20
  const marginBottom = 20
  const lineHeight = 7
  const maxY = pageHeight - marginBottom

  const lines = pdf.splitTextToSize(noticeText, 180)

  let y = marginTop

  for(let i = 0; i < lines.length; i++){
    if(y > maxY){
      pdf.addPage()
      y = marginTop
    }

    pdf.text(lines[i], 15, y)
    y += lineHeight
  }
	  // --- LIEN CLIQUABLE ---
  pdf.setTextColor(0, 0, 255)
  pdf.textWithLink(
    "Tim_Bricolage",
    15,
    y + 10,
    { url: "https://www.youtube.com/@Tim_Bricolage" }
  )
  pdf.setTextColor(0, 0, 0)
  // téléchargement
  pdf.save("Notice Hexalamp.pdf")
}

document.getElementById("validate").addEventListener("click", async ()=>{

  // ===== SAUVEGARDE DES INDEX ACTUELS =====
  const oldIndexes = new Map()
  for(let [key, h] of grid.entries()){
    oldIndexes.set(key, h.index)
  }

  // ===== MODE VALIDATION =====
  isValidated = true
  numberHexes()

  // ===== ANALYSE DES PIECES =====
  for(let h of grid.values()){
    analyzeHex(h)
  }

  drawGrid()

  // ===== GENERATION IMAGE =====
  const imgData = generateNumberedImage()

  // ===== GENERATION NOTICE =====
  const noticeText = generateNoticeText()

  // ===== GENERATION PDF =====
  await generatePDF(imgData, noticeText)

  // ===== RESTAURATION =====
  for(let [key, h] of grid.entries()){
    h.index = oldIndexes.get(key)
  }

  isValidated = false
  drawGrid()
})
