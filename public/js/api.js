/**
 * api.js — HTTP client wrapper for the VR Showroom REST API
 *
 * All functions return { data, error } objects.
 * Token is stored in localStorage.
 */

var API_BASE = '/api';

var api = (function() {

  function getToken() {
    return localStorage.getItem('vr_token') || null;
  }

  function setToken(token) {
    localStorage.setItem('vr_token', token);
  }

  function clearToken() {
    localStorage.removeItem('vr_token');
    localStorage.removeItem('vr_user');
  }

  function setUser(user) {
    localStorage.setItem('vr_user', JSON.stringify(user));
  }

  function getUser() {
    try {
      return JSON.parse(localStorage.getItem('vr_user') || 'null');
    } catch { return null; }
  }

  async function request(method, path, body) {
    var options = {
      method: method,
      headers: { 'Content-Type': 'application/json' }
    };
    var token = getToken();
    if (token) options.headers['Authorization'] = 'Bearer ' + token;
    if (body) options.body = JSON.stringify(body);

    try {
      var res = await fetch(API_BASE + path, options);
      var data = await res.json();
      if (!res.ok) return { data: null, error: data.error || 'Lỗi server' };
      return { data, error: null };
    } catch (err) {
      return { data: null, error: 'Không thể kết nối server. Hãy chắc chắn server đang chạy.' };
    }
  }

  /* ── Auth ─────────────────────────────────── */

  async function register(username, email, password) {
    var result = await request('POST', '/auth/register', { username, email, password });
    if (result.data) {
      setToken(result.data.token);
      setUser(result.data.user);
    }
    return result;
  }

  async function login(email, password) {
    var result = await request('POST', '/auth/login', { email, password });
    if (result.data) {
      setToken(result.data.token);
      setUser(result.data.user);
    }
    return result;
  }

  function logout() {
    clearToken();
  }

  async function getMe() {
    return await request('GET', '/auth/me');
  }

  /* ── Rooms ────────────────────────────────── */

  async function listRooms() {
    return await request('GET', '/rooms');
  }

  async function getRoom(id) {
    return await request('GET', '/rooms/' + id);
  }

  async function createRoom(name, roomType, walls, furniture, wallHeight) {
    return await request('POST', '/rooms', {
      name: name,
      room_type: roomType,
      walls: walls,
      furniture: furniture,
      wall_height: wallHeight
    });
  }

  async function updateRoom(id, name, roomType, walls, furniture, wallHeight) {
    return await request('PUT', '/rooms/' + id, {
      name: name,
      room_type: roomType,
      walls: walls,
      furniture: furniture,
      wall_height: wallHeight
    });
  }

  async function deleteRoom(id) {
    return await request('DELETE', '/rooms/' + id);
  }

  /* ── Catalog ──────────────────────────────── */

  async function getCatalog(roomType) {
    var path = roomType ? '/catalog/' + roomType : '/catalog';
    return await request('GET', path);
  }

  return {
    getToken, setToken, clearToken,
    getUser, setUser,
    register, login, logout, getMe,
    listRooms, getRoom, createRoom, updateRoom, deleteRoom,
    getCatalog
  };
})();
