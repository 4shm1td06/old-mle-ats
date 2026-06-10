import React, { useEffect, useState } from 'react';
import { useSupabase } from '../contexts/SupabaseContext';
import {
  DndContext,
  closestCenter,
  useDraggable,
  useDroppable
} from '@dnd-kit/core';

const STAGES = ['applied', 'screening', 'interview', 'offer', 'hired', 'rejected'];

function DraggableCard({ application }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: application.id,
  });

  const style = transform ? {
    transform: `translate(${transform.x}px, ${transform.y}px)`
  } : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className="bg-white p-3 rounded shadow mb-3 cursor-move"
    >
      <p className="font-bold">{application.candidates?.first_name} {application.candidates?.last_name}</p>
      <p className="text-sm text-gray-500">{application.jobs?.title}</p>
    </div>
  );
}

function DroppableColumn({ status, children }) {
  const { isOver, setNodeRef } = useDroppable({ id: status });
  const style = isOver ? 'bg-blue-50' : 'bg-gray-50';
  return (
    <div ref={setNodeRef} className={`flex-1 p-3 rounded border ${style}`}>
      <h2 className="font-semibold mb-2 capitalize">{status}</h2>
      {children}
    </div>
  );
}

export default function Applications() {
  const { supabase } = useSupabase();
  const [applications, setApplications] = useState({});

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    const { data, error } = await supabase
      .from('applications')
      .select('*, candidates(*), jobs(title)')
      .order('applied_at', { ascending: false });

    if (error) {
      console.error('Error:', error.message);
      return;
    }

    const grouped = {};
    STAGES.forEach(stage => grouped[stage] = []);
    data.forEach(app => {
      grouped[app.status || 'applied'].push(app);
    });

    setApplications(grouped);
  };

  const handleDragEnd = async (event) => {
    const { over, active } = event;

    if (over && over.id !== applications[active.id]?.status) {
      const updated = await supabase
        .from('applications')
        .update({ status: over.id })
        .eq('id', active.id);

      if (!updated.error) fetchApplications();
    }
  };

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-800 mb-6">Applications Pipeline</h1>

      <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <div className="flex gap-4 overflow-x-auto">
          {STAGES.map((stage) => (
            <DroppableColumn key={stage} status={stage}>
              {applications[stage]?.map((app) => (
                <DraggableCard key={app.id} application={app} />
              ))}
            </DroppableColumn>
          ))}
        </div>
      </DndContext>
    </div>
  );
}
