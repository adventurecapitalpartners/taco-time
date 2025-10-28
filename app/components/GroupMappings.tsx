"use client";

import { useState } from "react";

interface GroupMapping {
  pcoGroupId: string;
  pcoGroupName: string;
  ghlCampaign: string;
  tags: string[];
  enabled: boolean;
}

export function GroupMappings() {
  const [mappings, setMappings] = useState<GroupMapping[]>([
    {
      pcoGroupId: "123456",
      pcoGroupName: "Sunday Volunteers",
      ghlCampaign: "sunday_volunteer_campaign",
      tags: ["volunteer", "sunday"],
      enabled: true,
    },
    {
      pcoGroupId: "789012",
      pcoGroupName: "Small Group Leaders",
      ghlCampaign: "small_group_leaders",
      tags: ["leader", "small_group"],
      enabled: true,
    },
  ]);

  const [newMapping, setNewMapping] = useState({
    pcoGroupId: "",
    pcoGroupName: "",
    ghlCampaign: "",
    tags: "",
  });

  const handleAddMapping = () => {
    if (newMapping.pcoGroupId && newMapping.ghlCampaign) {
      const mapping: GroupMapping = {
        pcoGroupId: newMapping.pcoGroupId,
        pcoGroupName: newMapping.pcoGroupName || `Group ${newMapping.pcoGroupId}`,
        ghlCampaign: newMapping.ghlCampaign,
        tags: newMapping.tags.split(",").map(tag => tag.trim()).filter(Boolean),
        enabled: true,
      };
      
      setMappings([...mappings, mapping]);
      setNewMapping({ pcoGroupId: "", pcoGroupName: "", ghlCampaign: "", tags: "" });
    }
  };

  const handleToggleEnabled = (index: number) => {
    const updated = [...mappings];
    updated[index].enabled = !updated[index].enabled;
    setMappings(updated);
  };

  const handleRemoveMapping = (index: number) => {
    setMappings(mappings.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-6">
      {/* Existing Mappings */}
      <div className="space-y-3">
        {mappings.map((mapping, index) => (
          <div 
            key={mapping.pcoGroupId}
            className={`p-4 border rounded-lg ${
              mapping.enabled ? "bg-white" : "bg-gray-50"
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-2">
                  <h4 className="font-medium">{mapping.pcoGroupName}</h4>
                  <span className="text-xs bg-gray-200 px-2 py-1 rounded">
                    ID: {mapping.pcoGroupId}
                  </span>
                  {!mapping.enabled && (
                    <span className="text-xs bg-yellow-200 text-yellow-800 px-2 py-1 rounded">
                      Disabled
                    </span>
                  )}
                </div>
                <div className="text-sm text-gray-600 mt-1">
                  <div>Campaign: <code className="bg-gray-100 px-1 rounded">{mapping.ghlCampaign}</code></div>
                  <div>Tags: {mapping.tags.map(tag => (
                    <span key={tag} className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded mr-1 mt-1">
                      {tag}
                    </span>
                  ))}</div>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleToggleEnabled(index)}
                  className={`px-3 py-1 text-sm rounded ${
                    mapping.enabled 
                      ? "bg-green-100 text-green-800 hover:bg-green-200"
                      : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                  }`}
                >
                  {mapping.enabled ? "Enabled" : "Disabled"}
                </button>
                <button
                  onClick={() => handleRemoveMapping(index)}
                  className="px-3 py-1 text-sm bg-red-100 text-red-800 hover:bg-red-200 rounded"
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add New Mapping */}
      <div className="border-t pt-6">
        <h3 className="text-lg font-medium mb-4">Add New Group Mapping</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              PCO Group ID
            </label>
            <input
              type="text"
              value={newMapping.pcoGroupId}
              onChange={(e) => setNewMapping({ ...newMapping, pcoGroupId: e.target.value })}
              className="w-full p-2 border rounded-md"
              placeholder="123456"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Group Name (Optional)
            </label>
            <input
              type="text"
              value={newMapping.pcoGroupName}
              onChange={(e) => setNewMapping({ ...newMapping, pcoGroupName: e.target.value })}
              className="w-full p-2 border rounded-md"
              placeholder="Sunday Volunteers"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              GHL Campaign Name
            </label>
            <input
              type="text"
              value={newMapping.ghlCampaign}
              onChange={(e) => setNewMapping({ ...newMapping, ghlCampaign: e.target.value })}
              className="w-full p-2 border rounded-md"
              placeholder="volunteer_campaign"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tags (comma-separated)
            </label>
            <input
              type="text"
              value={newMapping.tags}
              onChange={(e) => setNewMapping({ ...newMapping, tags: e.target.value })}
              className="w-full p-2 border rounded-md"
              placeholder="volunteer, sunday, active"
            />
          </div>
        </div>
        <button
          onClick={handleAddMapping}
          disabled={!newMapping.pcoGroupId || !newMapping.ghlCampaign}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          Add Mapping
        </button>
      </div>

      {/* Configuration Help */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <h4 className="font-medium text-yellow-800 mb-2">Configuration Notes:</h4>
        <ul className="text-sm text-yellow-700 space-y-1">
          <li>• Find PCO Group IDs in the Planning Center admin under Groups</li>
          <li>• GHL Campaign names must match exactly with your GoHighLevel setup</li>
          <li>• Tags will be applied automatically when someone joins the PCO group</li>
          <li>• Disabled mappings will not trigger any syncing</li>
        </ul>
      </div>
    </div>
  );
}