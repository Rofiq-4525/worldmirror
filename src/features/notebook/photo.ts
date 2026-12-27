export async function preparePhoto(file:File) {
  const image=await createImageBitmap(file)
  const canvas=document.createElement('canvas')
  try {
    const scale=Math.min(1,1100/Math.max(image.width,image.height))
    canvas.width=Math.max(1,Math.floor(image.width*scale))
    canvas.height=Math.max(1,Math.floor(image.height*scale))
    const context=canvas.getContext('2d')
    if (!context) throw Error('Canvas unavailable')
    context.drawImage(image,0,0,canvas.width,canvas.height)
  } finally {
    image.close()
  }
  for (const quality of [.76,.48]) {
    const value=canvas.toDataURL('image/jpeg',quality)
    if (value.startsWith('data:image/jpeg;') && value.length<=900000) return value
  }
  throw Error('Image too large')
}
