import { NextRequest, NextResponse } from 'next/server'

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || ''

export async function POST(request: NextRequest) {
  try {
    const { topic, targetAudience, tone, platforms } = await request.json()

    if (!topic) {
      return NextResponse.json(
        { error: 'Topic is required' },
        { status: 400 }
      )
    }

    const audienceText = targetAudience ? `Target audience: ${targetAudience}` : 'General audience'

    const prompt = `Act as a professional scriptwriter and social media content creator.

Topic: ${topic}
${audienceText}
Tone: ${tone}
Platforms: ${platforms.join(', ')}

Tasks:
1. Write an engaging, clear, and concise script for a video or presentation on this topic. The script should be well-structured with an attention-grabbing opening, informative body, and strong conclusion.

2. Generate attention-grabbing social media posts based on the script content for each of these platforms: ${platforms.join(', ')}. For each platform, provide 3 variations.

Requirements:
- Ensure posts are relevant to the target audience
- Use a ${tone} tone
- Include calls-to-action to encourage sharing or interaction
- Adapt content length and style for each platform:
  * Twitter: Concise, punchy, use hashtags effectively (280 chars max)
  * LinkedIn: Professional, informative, longer-form content
  * Facebook: Engaging, conversational, medium length
  * Instagram: Visual-focused, use emojis, hashtags, engaging captions
- Each variation should offer a different approach or angle

Format your response as JSON with this exact structure:
{
  "script": "The full script content here...",
  "socialPosts": [
    {
      "platform": "platform_name",
      "variations": ["variation 1", "variation 2", "variation 3"]
    }
  ]
}

Generate compelling content that drives engagement and encourages community sharing.`

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 4096,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      }),
    })

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status}`)
    }

    const data = await response.json()
    const content = data.content[0]

    if (!content || content.type !== 'text') {
      throw new Error('Unexpected response type')
    }

    // Extract JSON from the response
    let jsonText = content.text
    const jsonMatch = jsonText.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      jsonText = jsonMatch[0]
    }

    const generatedContent = JSON.parse(jsonText)

    return NextResponse.json(generatedContent)
  } catch (error) {
    console.error('Error generating content:', error)
    return NextResponse.json(
      { error: 'Failed to generate content' },
      { status: 500 }
    )
  }
}
