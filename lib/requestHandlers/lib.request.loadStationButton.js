'use strict';
var RequestMediaRenderer = require('../lib.base.requestMediaRenderer');

/**
 * plays what is stored on a station button of a speaker, the same as pressing the button (see #68)
 *
 * The media server knows the content of each station button as an item '0/Renderers/<speaker udn>/StationButtons/<n>'.
 * Most content (radio stations, playlists, ...) is played by loading this item with 'dlna-playsingle', the same way the
 * speaker does it when the button is pressed. Spotify content is stored as a 'spotify-preset' uri. The host does not
 * start it via 'dlna-playsingle', so for Spotify the stored uri is set directly together with the metadata of the button
 * (like loadSpotify does). Spotify needs multi room mode and the system must have been played to from the Spotify app
 *
 * The line in button of a speaker is not stored as a station button. With 'value=lineIn' the line in of the speaker
 * (item '0/Line In/<speaker udn>') is played instead, the same as the request loadLineIn
 */
module.exports = class Request_LoadStationButton extends RequestMediaRenderer
{
    constructor()
    {
        super();
    }


    isAllowedForRoomRenderer()
    {
        return false;
    }


    decodeXml(_value)
    {
        return String(_value).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&apos;/g, "'").replace(/&amp;/g, "&");
    }


    /**
     * reads the object id which is stored on the station button of a room. A room may have more than one speaker,
     * the first speaker which has the button assigned is used
     * @param {Object} the Raumfeld media server
     * @param {Array} the udns of the speakers of the room
     * @param {Integer} the number of the button
     * @return {Promise} a promise with the object id or "" if the button is not assigned on any speaker
     */
    async getStationButtonObjectId(_mediaServer, _rendererUdns, _button)
    {
        for(var i=0; i<_rendererUdns.length; i++)
        {
            var data = await _mediaServer.getStationButtonAssignment(_rendererUdns[i], _button);
            if(data && data.ObjectID)
                return data.ObjectID;
        }
        return "";
    }


    async loadStationButton(_mediaRendererVirtual, _roomName, _rendererUdns, _button)
    {
        var mediaServer = this.managerDisposer.deviceManager.getRaumfeldMediaServer();
        if(!mediaServer)
            throw new Error("Raumfeld media server not found");

        var objectId = await this.getStationButtonObjectId(mediaServer, _rendererUdns, _button);
        if(!objectId)
            throw new Error("Station button " + _button + " of room '" + _roomName + "' is not assigned");

        // the metadata of the button contains the title, cover, ... and for Spotify the 'spotify-preset' uri
        var metadata = await mediaServer.browse(objectId, "BrowseMetadata");
        var resMatch = (metadata || "").match(/<res\b[^>]*protocolInfo="spotify-preset:[^"]*"[^>]*>([^<]+)<\/res>/);

        this.logDebug("Load station button " + _button + " of room '" + _roomName + "' (" + objectId + (resMatch ? ", Spotify" : "") + ")");

        if(resMatch)
            return _mediaRendererVirtual.setAvTransportUri(this.decodeXml(resMatch[1]), metadata, this.waitTillConfirmed());
        return _mediaRendererVirtual.loadSingle(objectId, metadata, false, this.waitTillConfirmed());
    }


    /**
     * plays the line in of a room. Only speakers with a line in have an item in '0/Line In', the first speaker of the
     * room which has one is used. The metadata of the item is sent along, so the zone shows the line in as title
     */
    async loadLineIn(_mediaRendererVirtual, _roomName, _rendererUdns)
    {
        var mediaServer = this.managerDisposer.deviceManager.getRaumfeldMediaServer();
        if(!mediaServer)
            throw new Error("Raumfeld media server not found");

        var lineIns = await mediaServer.browse("0/Line In");
        for(var i=0; i<_rendererUdns.length; i++)
        {
            var objectId = "0/Line In/" + this.encodeString(_rendererUdns[i]);
            if((lineIns || "").indexOf('id="' + objectId + '"') < 0)
                continue;
            var metadata = await mediaServer.browse(objectId, "BrowseMetadata");
            this.logDebug("Load line in of room '" + _roomName + "' (" + objectId + ")");
            return _mediaRendererVirtual.loadSingle(objectId, metadata, false, this.waitTillConfirmed());
        }
        throw new Error("Room '" + _roomName + "' has no line in");
    }


    runAction(_resolve, _reject, _mediaRendererVirtual, _mediaRendererRoom, _roomUdn)
    {
        var self = this;
        var value = this.getQueryValue("value", "");
        var button = parseInt(value, 10);
        var lineIn = /^\s*line-?in\s*$/i.test(value);

        if(!lineIn && (!/^\s*\d+\s*$/.test(value) || button < 1))
        {
            this.logError("'value' parameter has to be the number of the station button (e.g. 1) or 'lineIn'");
            _reject(new Error("'value' parameter has to be the number of the station button (e.g. 1) or 'lineIn'"));
            return;
        }

        // the buttons of the room given with 'room' are used, by default the buttons of the room given with 'id'
        var room = this.getQueryValue("room", "");
        if(room == "")
            room = this.getQueryValue("id", "");

        var zoneManager = this.managerDisposer.zoneManager;
        var rendererUdns = room ? zoneManager.getRendererUdnsForRoomUdnOrName(room) : [];
        if(!rendererUdns.length)
        {
            this.logError("Room '" + room + "' for the station buttons not found. Use a room name in 'id' or set 'room'");
            _reject(new Error("Room '" + room + "' for the station buttons not found. Use a room name in 'id' or set 'room'"));
            return;
        }
        var roomName = zoneManager.getRoomNameForMediaRendererUDN(rendererUdns[0]) || room;

        var buttonName = lineIn ? "line in" : "station button " + button;
        var promise = lineIn ? this.loadLineIn(_mediaRendererVirtual, roomName, rendererUdns)
                             : this.loadStationButton(_mediaRendererVirtual, roomName, rendererUdns, button);

        promise.then(function(_data){
                _resolve(_data);
            }).catch(function(_data){
                self.logError("Loading " + buttonName + " of room '" + roomName + "' failed: ", _data);
                _reject(_data);
            });
    }
}
