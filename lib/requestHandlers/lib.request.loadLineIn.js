'use strict';
var RequestMediaRenderer = require('../lib.base.requestMediaRenderer');

/**
 * plays the line in of a room in the zone given with 'id'. The room is given with 'room' or 'value', by default it is
 * the room given with 'id', like the line in button on the speaker (see #109). This is the same as
 * 'loadStationButton?value=lineIn'
 */
module.exports = class Request_LoadLineIn extends RequestMediaRenderer
{
    constructor()
    {
        super();
    }


    isAllowedForRoomRenderer()
    {
        return false;
    }


    runAction(_resolve, _reject, _mediaRendererVirtual, _mediaRendererRoom, _roomUdn)
    {
        var self = this;
        var room = this.getQueryValue("room", "");
        if (room == "")
            room = this.getQueryValue("value", "");
        if (room == "")
            room = this.getQueryValue("id", "");

        var zoneManager = this.managerDisposer.zoneManager;
        var rendererUdns = room ? zoneManager.getRendererUdnsForRoomUdnOrName(room) : [];
        if(!rendererUdns.length)
        {
            this.logError("Room '" + room + "' for the line in not found. Use a room name in 'id' or set 'room' (or 'value')");
            _reject(new Error("Room '" + room + "' for the line in not found. Use a room name in 'id' or set 'room' (or 'value')"));
            return;
        }
        var roomName = zoneManager.getRoomNameForMediaRendererUDN(rendererUdns[0]) || room;

        this.loadLineInOfRoom(_mediaRendererVirtual, roomName, rendererUdns).then(function(_data){
                _resolve(_data);
            }).catch(function(_data){
                self.logError("Loading line in of room '" + roomName + "' failed: ", _data);
                _reject(_data);
            });
    }
}
