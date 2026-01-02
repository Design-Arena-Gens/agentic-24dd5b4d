'use client'

import { useState } from 'react'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

export default function Home() {
  const [activeTab, setActiveTab] = useState<'qna' | 'video'>('qna')
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)

  const [videoPrompt, setVideoPrompt] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [videoLoading, setVideoLoading] = useState(false)
  const [videoStatus, setVideoStatus] = useState('')

  const handleQnA = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim()) return

    const userMessage: Message = { role: 'user', content: input }
    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [...messages, userMessage] }),
      })

      const data = await response.json()

      if (data.error) {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: `Error: ${data.error}`
        }])
      } else {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: data.response
        }])
      }
    } catch (error) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Error: Failed to get response'
      }])
    } finally {
      setLoading(false)
    }
  }

  const handleTextToVideo = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!videoPrompt.trim()) return

    setVideoLoading(true)
    setVideoUrl('')
    setVideoStatus('Starting video generation...')

    try {
      const response = await fetch('/api/text-to-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: videoPrompt }),
      })

      const data = await response.json()

      if (data.error) {
        setVideoStatus(`Error: ${data.error}`)
        return
      }

      setVideoStatus('Video generation in progress... This may take a few minutes.')

      // Poll for completion
      let predictionId = data.id
      let attempts = 0
      const maxAttempts = 60 // 5 minutes max

      const pollInterval = setInterval(async () => {
        attempts++

        if (attempts > maxAttempts) {
          clearInterval(pollInterval)
          setVideoStatus('Video generation timed out. Please try again.')
          setVideoLoading(false)
          return
        }

        try {
          const statusResponse = await fetch(`/api/text-to-video?id=${predictionId}`)
          const statusData = await statusResponse.json()

          if (statusData.status === 'succeeded') {
            clearInterval(pollInterval)
            setVideoUrl(statusData.output)
            setVideoStatus('Video generated successfully!')
            setVideoLoading(false)
          } else if (statusData.status === 'failed') {
            clearInterval(pollInterval)
            setVideoStatus('Video generation failed. Please try again.')
            setVideoLoading(false)
          } else {
            setVideoStatus(`Processing... (${statusData.status})`)
          }
        } catch (error) {
          clearInterval(pollInterval)
          setVideoStatus('Error checking video status')
          setVideoLoading(false)
        }
      }, 5000) // Check every 5 seconds

    } catch (error) {
      setVideoStatus('Error: Failed to start video generation')
      setVideoLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-800 mb-2">
            AI Agent Platform
          </h1>
          <p className="text-gray-600 text-lg">
            Question & Answer AI + Text to Video Generator
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="flex justify-center mb-6">
          <div className="bg-white rounded-lg shadow-md p-1 inline-flex">
            <button
              onClick={() => setActiveTab('qna')}
              className={`px-6 py-3 rounded-md font-medium transition-all ${
                activeTab === 'qna'
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Q&A Agent
            </button>
            <button
              onClick={() => setActiveTab('video')}
              className={`px-6 py-3 rounded-md font-medium transition-all ${
                activeTab === 'video'
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Text to Video
            </button>
          </div>
        </div>

        {/* Q&A Section */}
        {activeTab === 'qna' && (
          <div className="bg-white rounded-xl shadow-xl p-6">
            <div className="mb-4">
              <h2 className="text-2xl font-semibold text-gray-800 mb-2">
                Ask Me Anything
              </h2>
              <p className="text-gray-600">
                Get intelligent answers to your questions
              </p>
            </div>

            <div className="border rounded-lg p-4 h-96 overflow-y-auto mb-4 bg-gray-50">
              {messages.length === 0 ? (
                <div className="text-center text-gray-400 mt-20">
                  <p className="text-lg">Start a conversation!</p>
                  <p className="text-sm mt-2">Ask any question to get started</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {messages.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`flex ${
                        msg.role === 'user' ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <div
                        className={`max-w-[80%] rounded-lg p-4 ${
                          msg.role === 'user'
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white border border-gray-200 text-gray-800'
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      </div>
                    </div>
                  ))}
                  {loading && (
                    <div className="flex justify-start">
                      <div className="bg-white border border-gray-200 rounded-lg p-4">
                        <div className="flex space-x-2">
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-100"></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200"></div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <form onSubmit={handleQnA} className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type your question here..."
                className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-800"
                disabled={loading}
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="px-6 py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              >
                Send
              </button>
            </form>
          </div>
        )}

        {/* Text to Video Section */}
        {activeTab === 'video' && (
          <div className="bg-white rounded-xl shadow-xl p-6">
            <div className="mb-4">
              <h2 className="text-2xl font-semibold text-gray-800 mb-2">
                Text to Video Generator
              </h2>
              <p className="text-gray-600">
                Transform your text descriptions into videos
              </p>
            </div>

            <form onSubmit={handleTextToVideo} className="mb-6">
              <textarea
                value={videoPrompt}
                onChange={(e) => setVideoPrompt(e.target.value)}
                placeholder="Describe the video you want to generate... (e.g., 'A serene sunset over the ocean with waves gently rolling')"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-800 h-32 resize-none"
                disabled={videoLoading}
              />
              <button
                type="submit"
                disabled={videoLoading || !videoPrompt.trim()}
                className="mt-3 w-full px-6 py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              >
                {videoLoading ? 'Generating Video...' : 'Generate Video'}
              </button>
            </form>

            {videoStatus && (
              <div className={`p-4 rounded-lg mb-4 ${
                videoStatus.includes('Error') || videoStatus.includes('failed')
                  ? 'bg-red-100 text-red-800'
                  : videoStatus.includes('success')
                  ? 'bg-green-100 text-green-800'
                  : 'bg-blue-100 text-blue-800'
              }`}>
                {videoStatus}
              </div>
            )}

            {videoUrl && (
              <div className="border rounded-lg p-4 bg-gray-50">
                <h3 className="text-lg font-semibold text-gray-800 mb-3">
                  Generated Video
                </h3>
                <video
                  src={videoUrl}
                  controls
                  className="w-full rounded-lg"
                  autoPlay
                  loop
                >
                  Your browser does not support the video tag.
                </video>
                <a
                  href={videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-block px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                >
                  Open in New Tab
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  )
}
