// src/app/api/recipes/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createRecipe, listRecipes } from '@/db/queries/recipes';
import { getCurrentUser } from '@/lib/supabase/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const recipes = await listRecipes(user.id);
    return NextResponse.json({ recipes });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  let body: { name: string; servings: number; notes?: string; ingredients: { food_id: string; grams: number }[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (!body.name || !body.ingredients?.length) {
    return NextResponse.json({ error: 'name and ingredients are required' }, { status: 400 });
  }

  try {
    const recipe = await createRecipe(
      user.id,
      { name: body.name, servings: body.servings ?? 1, notes: body.notes },
      body.ingredients
    );
    return NextResponse.json(recipe, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
