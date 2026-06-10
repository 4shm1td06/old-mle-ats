import React, { useState } from 'react';
import axios from 'axios';
import { PaperAirplaneIcon } from '@heroicons/react/24/solid';
import { ArrowBigLeft, ArrowBigRight, ArrowBigUp, ArrowUpNarrowWide, SendIcon, UploadIcon } from 'lucide-react';

const AI = () => {
  const [file, setFile] = useState(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([]);

  const sendMessage = async () => {
    if (!input.trim() && !file) return;

    setLoading(true);

    if (file) {
      const formData = new FormData();
      formData.append('file', file);

      setMessages((prev) => [...prev, { type: 'user', content: `Uploaded: ${file.name}` }]);

      try {
        const res = await axios.post('http://your-server-host/api/analyze', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        const output = res.data?.output || 'No response from AI.';
        setMessages((prev) => [...prev, { type: 'ai', content: output }]);
      } catch (err) {
        console.error(err);
        setMessages((prev) => [...prev, { type: 'ai', content: '❌ Error processing the file.' }]);
      } finally {
        setFile(null); // Reset file after upload
      }
    }

    if (input.trim()) {
      setMessages((prev) => [...prev, { type: 'user', content: input }]);
      try {
        const res = await axios.post('http://your-server-host/api/chat', {
          prompt: input,
        });
        const reply = res.data?.output || 'No response from AI.';
        setMessages((prev) => [...prev, { type: 'ai', content: reply }]);
      } catch (err) {
        console.error(err);
        setMessages((prev) => [...prev, { type: 'ai', content: '❌ Error generating response.' }]);
      }
      setInput('');
    }

    setLoading(false);
  };

  return (
    <div className="h-screen bg-[#0e0e0e] flex flex-col items-center text-white">
      <div className="w-full max-w-3xl flex-grow p-6 overflow-y-auto">
        <h1 className="text-3xl font-bold text-center text-green-400 mb-6">AI Chat Assistant</h1>

        <div className="flex flex-col gap-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`max-w-[80%] p-3 rounded-xl text-sm whitespace-pre-wrap ${
                msg.type === 'user'
                  ? 'self-end bg-blue-600'
                  : 'self-start bg-gray-700'
              }`}
            >
              {msg.content}
            </div>
          ))}

          {loading && (
            <div className="self-start bg-gray-700 max-w-[80%] p-3 rounded-xl text-sm italic animate-pulse">
              AI is thinking...
            </div>
          )}
        </div>
      </div>

      <div className="w-full max-w-3xl border-t border-white/10 p-4 bg-[#1a1a1a] flex flex-col gap-2 sm:flex-row items-center">
        <input
          type="file"
          accept=".pdf,image/*"
          onChange={(e) => setFile(e.target.files[0])}
          className="text-sm text-white file:mr-4 file:py-1 file:px-4
            file:rounded-full file:border-0
            file:text-sm file:font-semibold
            file:bg-blue-600 file:text-white
            hover:file:bg-blue-700"
        />

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask something..."
          className="flex-1 bg-[#2a2a2a] text-white p-2 rounded border border-white/10"
          onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
        />

        <button
          onClick={sendMessage}
          disabled={loading || (!input.trim() && !file)}
          className={`p-2 rounded-full ${loading ? 'bg-gray-600' : 'bg-blue-600 hover:bg-blue-700'}`}
        >
          <ArrowBigLeft className="h-5 w-5 rotate-90 text-white" />
        </button>
      </div>
    </div>
  );
};

export default AI;
