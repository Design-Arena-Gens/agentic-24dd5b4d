import { NextRequest, NextResponse } from 'next/server'
import Replicate from 'replicate'

export async function POST(request: NextRequest) {
  try {
    const { prompt } = await request.json()

    const apiToken = process.env.REPLICATE_API_TOKEN

    if (!apiToken) {
      return NextResponse.json(
        { error: 'Replicate API token not configured. Add REPLICATE_API_TOKEN to environment variables.' },
        { status: 500 }
      )
    }

    const replicate = new Replicate({
      auth: apiToken,
    })

    // Using Zeroscope text-to-video model
    const prediction = await replicate.predictions.create({
      version: "9f747673945c62801b13b84701c783929c0ee784e4748ec062204894dda1a351",
      input: {
        prompt: prompt,
        num_frames: 24,
        num_inference_steps: 50,
      },
    })

    return NextResponse.json({
      id: prediction.id,
      status: prediction.status
    })
  } catch (error: any) {
    console.error('Text-to-video error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to generate video' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { error: 'Prediction ID required' },
        { status: 400 }
      )
    }

    const apiToken = process.env.REPLICATE_API_TOKEN

    if (!apiToken) {
      return NextResponse.json(
        { error: 'Replicate API token not configured' },
        { status: 500 }
      )
    }

    const replicate = new Replicate({
      auth: apiToken,
    })

    const prediction = await replicate.predictions.get(id)

    return NextResponse.json({
      status: prediction.status,
      output: prediction.output,
      error: prediction.error,
    })
  } catch (error: any) {
    console.error('Status check error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to check video status' },
      { status: 500 }
    )
  }
}
