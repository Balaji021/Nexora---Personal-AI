
import { createClient } from '@supabase/supabase-js';
import { UserProfile } from '../types';

// Credentials provided by user
const SUPABASE_URL = 'https://erfzfundxaejdfyttamk.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVyZnpmdW5keGFlamRmeXR0YW1rIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM2MTk0MDUsImV4cCI6MjA3OTE5NTQwNX0.H4Y2x9WtAqi1-Y2UrrUHfDIoDmkmf08K63JzznS7P00';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/**
 * Uploads a file (Resume or Avatar) to Supabase Storage 'resumes' bucket
 * Note: Reusing 'resumes' bucket for demo simplicity as it is already public.
 * @param file The File object from the input
 * @param userId A unique identifier for the user
 * @returns The public URL of the uploaded file
 */
export const uploadFile = async (file: File, userId: string): Promise<{ url: string | null, error: any }> => {
  try {
    // Sanitize filename
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}-${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `${fileName}`;

    // Upload to 'resumes' bucket
    const { data, error } = await supabase.storage
      .from('resumes')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (error) {
      throw error;
    }

    // Get Public URL
    const { data: publicUrlData } = supabase.storage
      .from('resumes')
      .getPublicUrl(filePath);

    return { url: publicUrlData.publicUrl, error: null };

  } catch (error) {
    console.error('Supabase Upload Error:', error);
    return { url: null, error };
  }
};

// --- PERSISTENCE HELPERS ---

export const saveUserProfile = async (user: UserProfile) => {
  // 1. Save to LocalStorage (Immediate Sync / Offline Support)
  try {
    localStorage.setItem('nexora_user_profile', JSON.stringify(user));
  } catch (e) {
    console.error("LocalStorage Error:", e);
  }

  // 2. Save to Supabase Database (Cloud Persistence)
  // This requires the 'profiles' table to exist.
  try {
    const { error } = await supabase
      .from('profiles')
      .upsert({
        email: user.email,
        first_name: user.firstName,
        last_name: user.lastName,
        avatar_url: user.avatarUrl,
        bot_avatar_url: user.botAvatarUrl,
        linkedin: user.linkedIn,
        github: user.github,
        portfolio: user.portfolio,
        context_data: user.contextData,
        sessions: user.sessions, // JSONB column in Supabase
        updated_at: new Date().toISOString(),
      }, { onConflict: 'email' });

    if (error) {
      console.warn("Supabase DB Save Error (Check if 'profiles' table exists):", error.message);
    }
  } catch (err) {
    console.error("DB Connection Error:", err);
  }
};

export const loadUserProfile = async (defaultUser: UserProfile): Promise<UserProfile> => {
  // 1. Try LocalStorage first (Fastest load)
  try {
    const localData = localStorage.getItem('nexora_user_profile');
    if (localData) {
      const parsed = JSON.parse(localData);
      // We merge with default to ensure new fields (like sessions) exist if local storage is old
      return { ...defaultUser, ...parsed };
    }
  } catch (e) {
    console.error(e);
  }

  // 2. Try Supabase (Single Source of Truth)
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('email', defaultUser.email)
      .single();

    if (error && error.code !== 'PGRST116') { // Ignore 'not found' errors
       console.warn("Supabase Load Error:", error.message);
    }

    if (data) {
      return {
        ...defaultUser,
        firstName: data.first_name || defaultUser.firstName,
        lastName: data.last_name || defaultUser.lastName,
        avatarUrl: data.avatar_url || defaultUser.avatarUrl,
        botAvatarUrl: data.bot_avatar_url || defaultUser.botAvatarUrl,
        linkedIn: data.linkedin || defaultUser.linkedIn,
        github: data.github || defaultUser.github,
        portfolio: data.portfolio || defaultUser.portfolio,
        contextData: data.context_data || defaultUser.contextData,
        sessions: data.sessions || []
      };
    }
  } catch (err) {
    console.warn("Could not load from DB, using defaults/local.");
  }

  return defaultUser;
};
