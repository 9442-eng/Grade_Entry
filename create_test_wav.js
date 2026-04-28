// 创建一个简单的 WAV 文件用于测试
// WAV 文件格式：44 字节头 + 音频数据

function createWavHeader(sampleRate, numChannels, bitsPerSample, dataSize) {
  const buffer = Buffer.alloc(44)
  const byteRate = sampleRate * numChannels * bitsPerSample / 8
  const blockAlign = numChannels * bitsPerSample / 8

  // RIFF chunk descriptor
  buffer.write('RIFF', 0)
  buffer.writeUInt32LE(36 + dataSize, 4)
  buffer.write('WAVE', 8)

  // fmt sub-chunk
  buffer.write('fmt ', 12)
  buffer.writeUInt32LE(16, 16) // Subchunk1Size (16 for PCM)
  buffer.writeUInt16LE(1, 20) // AudioFormat (1 for PCM)
  buffer.writeUInt16LE(numChannels, 22)
  buffer.writeUInt32LE(sampleRate, 24)
  buffer.writeUInt32LE(byteRate, 28)
  buffer.writeUInt16LE(blockAlign, 32)
  buffer.writeUInt16LE(bitsPerSample, 34)

  // data sub-chunk
  buffer.write('data', 36)
  buffer.writeUInt32LE(dataSize, 40)

  return buffer
}

// 创建一个 0.1 秒的静音 WAV 文件（16kHz, 单声道, 16-bit）
const sampleRate = 16000
const duration = 0.1 // 秒
const numSamples = Math.floor(sampleRate * duration)
const dataSize = numSamples * 2 // 16-bit = 2 bytes per sample
const header = createWavHeader(sampleRate, 1, 16, dataSize)
const data = Buffer.alloc(dataSize).fill(0) // 静音
const wavBuffer = Buffer.concat([header, data])

const base64 = wavBuffer.toString('base64')
console.log('WAV 文件大小:', wavBuffer.length)
console.log('Base64 数据长度:', base64.length)
console.log('Base64 数据:', base64.substring(0, 100) + '...')

// 保存到文件（用于测试）
const fs = require('fs')
fs.writeFileSync('/tmp/test_audio.wav', wavBuffer)
console.log('测试 WAV 文件已保存到 /tmp/test_audio.wav')
console.log('\n=== Base64 数据（用于测试）===')
console.log(base64)
